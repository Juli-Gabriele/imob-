package io.github.imob.shared.storage;

import io.github.imob.shared.exception.NaoEncontradoException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

/** Salva arquivos com nome UUID numa pasta fora da aplicação ({@code STORAGE_PATH}). */
@Service
public class DiscoLocalStorageService implements StorageService {

    private final Path raiz;

    public DiscoLocalStorageService(@Value("${imob.storage.path}") String pasta) {
        this.raiz = Path.of(pasta).toAbsolutePath().normalize();
        try {
            Files.createDirectories(raiz);
        } catch (IOException e) {
            throw new UncheckedIOException("Não foi possível criar a pasta de arquivos " + raiz, e);
        }
    }

    @Override
    public String salvar(InputStream conteudo, String extensao) {
        String nome = UUID.randomUUID() + "." + extensao;
        try {
            Files.copy(conteudo, raiz.resolve(nome), StandardCopyOption.REPLACE_EXISTING);
            return nome;
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao salvar arquivo", e);
        }
    }

    @Override
    public Resource carregar(String caminho) {
        Path arquivo = resolver(caminho);
        if (!Files.exists(arquivo)) {
            throw new NaoEncontradoException("Arquivo não encontrado.");
        }
        return new FileSystemResource(arquivo);
    }

    @Override
    public void remover(String caminho) {
        try {
            Files.deleteIfExists(resolver(caminho));
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao remover arquivo", e);
        }
    }

    private Path resolver(String caminho) {
        Path arquivo = raiz.resolve(caminho).normalize();
        if (!arquivo.startsWith(raiz)) {
            throw new NaoEncontradoException("Arquivo não encontrado.");
        }
        return arquivo;
    }
}
