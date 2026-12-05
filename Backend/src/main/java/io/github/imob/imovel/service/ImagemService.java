package io.github.imob.imovel.service;

import io.github.imob.imovel.dto.ImovelDtos.ImagemRequest;
import io.github.imob.imovel.dto.ImovelDtos.ImagemResponse;
import io.github.imob.imovel.mapper.ImovelMapper;
import io.github.imob.imovel.model.ImagemImovel;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.imovel.model.StatusAprovacao;
import io.github.imob.imovel.repository.ImagemImovelRepository;
import io.github.imob.shared.exception.ArquivoInvalidoException;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.storage.StorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.Instant;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

/**
 * Imagens do imóvel (seção 4.3): JPEG, PNG e WebP confirmados pela assinatura do arquivo,
 * até 5 MB e até 20 por imóvel, exatamente uma capa.
 */
@Service
@RequiredArgsConstructor
public class ImagemService {

    public static final long TAMANHO_MAXIMO = 5L * 1024 * 1024;
    public static final int MAXIMO_POR_IMOVEL = 20;

    private final ImovelService imovelService;
    private final ImagemImovelRepository repository;
    private final StorageService storage;
    private final ImovelMapper mapper;

    public record Arquivo(Resource recurso, String mime) {
    }

    @Transactional
    public ImagemResponse enviar(UsuarioLogado u, Long imovelId, MultipartFile arquivo) {
        Imovel i = imovelService.obterGerenciavel(u, imovelId);
        if (arquivo == null || arquivo.isEmpty()) {
            throw new ArquivoInvalidoException(HttpStatus.BAD_REQUEST, "Envie um arquivo de imagem.");
        }
        if (arquivo.getSize() > TAMANHO_MAXIMO) {
            throw new ArquivoInvalidoException(HttpStatus.PAYLOAD_TOO_LARGE, "A imagem passa do limite de 5 MB.");
        }
        if (i.getImagens().size() >= MAXIMO_POR_IMOVEL) {
            throw new RegraNegocioException("LIMITE_IMAGENS", "O imóvel já tem o máximo de 20 imagens.");
        }
        byte[] bytes = ler(arquivo);
        TipoImagem tipo = TipoImagem.detectar(bytes);
        if (tipo == null) {
            throw new ArquivoInvalidoException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Formato aceito: JPEG, PNG ou WebP.");
        }
        String caminho = storage.salvar(new ByteArrayInputStream(bytes), tipo.extensao);
        removerArquivoSeDesfeito(caminho);

        ImagemImovel img = new ImagemImovel();
        img.setImovel(i);
        img.setCaminho(caminho);
        img.setNomeOriginal(nomeSeguro(arquivo.getOriginalFilename()));
        img.setMime(tipo.mime);
        img.setTamanho(bytes.length);
        img.setOrdem(i.getImagens().stream().mapToInt(ImagemImovel::getOrdem).max().orElse(-1) + 1);
        img.setCapa(i.getImagens().isEmpty());
        img.setEnviadaEm(Instant.now());
        i.getImagens().add(img);
        repository.save(img);
        return mapper.imagem(i, img);
    }

    /** Muda a ordem e/ou define a capa (sempre exatamente uma). */
    @Transactional
    public List<ImagemResponse> atualizar(UsuarioLogado u, Long imovelId, Long imagemId, ImagemRequest req) {
        Imovel i = imovelService.obterGerenciavel(u, imovelId);
        ImagemImovel alvo = buscar(i, imagemId);
        if (Boolean.TRUE.equals(req.capa())) {
            i.getImagens().forEach(img -> img.setCapa(img == alvo));
        }
        if (req.ordem() != null) {
            List<ImagemImovel> ordenadas = new java.util.ArrayList<>(i.getImagens().stream()
                    .sorted(Comparator.comparingInt(ImagemImovel::getOrdem)).toList());
            ordenadas.remove(alvo);
            ordenadas.add(Math.min(req.ordem(), ordenadas.size()), alvo);
            for (int n = 0; n < ordenadas.size(); n++) {
                ordenadas.get(n).setOrdem(n);
            }
        }
        return i.getImagens().stream().sorted(Comparator.comparingInt(ImagemImovel::getOrdem))
                .map(img -> mapper.imagem(i, img)).toList();
    }

    @Transactional
    public void remover(UsuarioLogado u, Long imovelId, Long imagemId) {
        Imovel i = imovelService.obterGerenciavel(u, imovelId);
        ImagemImovel alvo = buscar(i, imagemId);
        if (i.getImagens().size() == 1 && i.getStatusAprovacao() != StatusAprovacao.RASCUNHO
                && i.getStatusAprovacao() != StatusAprovacao.REJEITADO) {
            throw new RegraNegocioException("IMAGEM_OBRIGATORIA",
                    "Imóvel enviado para aprovação ou publicado precisa de pelo menos 1 imagem.");
        }
        i.getImagens().remove(alvo);
        if (alvo.isCapa()) {
            i.getImagens().stream().min(Comparator.comparingInt(ImagemImovel::getOrdem)).ifPresent(p -> p.setCapa(true));
        }
        String caminho = alvo.getCaminho();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                storage.remover(caminho);
            }
        });
    }

    /** Arquivo de uma imagem de imóvel publicado, ou de imóvel que o usuário gerencia. */
    @Transactional(readOnly = true)
    public Arquivo arquivo(UsuarioLogado u, Long imovelId, Long imagemId) {
        Imovel i = imovelService.obter(imovelId);
        if (!i.publicado()) {
            imovelService.obterGerenciavel(u, imovelId);
        }
        ImagemImovel img = buscar(i, imagemId);
        return new Arquivo(storage.carregar(img.getCaminho()), img.getMime());
    }

    private ImagemImovel buscar(Imovel i, Long imagemId) {
        return i.getImagens().stream().filter(img -> img.getId().equals(imagemId)).findFirst()
                .orElseThrow(() -> new NaoEncontradoException("Imagem não encontrada."));
    }

    private void removerArquivoSeDesfeito(String caminho) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    if (status == STATUS_ROLLED_BACK) {
                        storage.remover(caminho);
                    }
                }
            });
        }
    }

    private static byte[] ler(MultipartFile arquivo) {
        try (InputStream in = arquivo.getInputStream()) {
            return in.readAllBytes();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static String nomeSeguro(String nome) {
        if (nome == null) {
            return null;
        }
        String base = nome.replace('\\', '/');
        base = base.substring(base.lastIndexOf('/') + 1);
        return base.length() > 255 ? base.substring(0, 255) : base;
    }

    /** Tipo detectado pela assinatura (magic bytes), não pela extensão. */
    enum TipoImagem {
        JPEG("image/jpeg", "jpg"),
        PNG("image/png", "png"),
        WEBP("image/webp", "webp");

        final String mime;
        final String extensao;

        TipoImagem(String mime, String extensao) {
            this.mime = mime;
            this.extensao = extensao;
        }

        static TipoImagem detectar(byte[] b) {
            if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
                return JPEG;
            }
            byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
            if (b.length >= 8 && Arrays.equals(Arrays.copyOf(b, 8), png)) {
                return PNG;
            }
            if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                    && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
                return WEBP;
            }
            return null;
        }
    }
}
