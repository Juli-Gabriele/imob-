package io.github.imob.corretor.service;

import io.github.imob.corretor.dto.CorretorDtos.CorretorContatoResponse;
import io.github.imob.corretor.dto.CorretorDtos.CorretorResponse;
import io.github.imob.corretor.dto.CorretorDtos.EditarCorretorRequest;
import io.github.imob.corretor.dto.CorretorDtos.PerfilCorretorRequest;
import io.github.imob.corretor.mapper.CorretorMapper;
import io.github.imob.corretor.model.Corretor;
import io.github.imob.corretor.repository.CorretorRepository;
import io.github.imob.shared.exception.ConflitoException;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.persistence.Textos;
import io.github.imob.shared.web.ContatoWhatsapp;
import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.model.StatusConta;
import io.github.imob.usuario.model.Usuario;
import io.github.imob.usuario.service.PapelRegras;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/** Perfil de corretor (seção 2.6). Criado no auto-cadastro ou pelo admin; CPF e CRECI são obrigatórios e únicos. */
@Service
@RequiredArgsConstructor
public class CorretorService {

    private final CorretorRepository repository;
    private final CorretorMapper mapper;

    /** Corretores com conta ativa e o link de WhatsApp de cada um. */
    @Transactional(readOnly = true)
    public List<CorretorContatoResponse> contatos() {
        return repository.findByUsuarioStatusOrderByNomeAsc(StatusConta.ATIVA).stream()
                .map(c -> new CorretorContatoResponse(c.getId(), c.getNome(), c.getCreci(), c.getCreciUf(),
                        ContatoWhatsapp.de(Papel.CORRETOR, c.getNome(), c.getTelefone(),
                                "Olá, " + c.getNome() + "! Vim pelo Imob+ e gostaria de falar com um corretor.")))
                .toList();
    }

    @Transactional
    public Corretor criar(Usuario usuario, PerfilCorretorRequest dados) {
        PapelRegras.validarNovoPapel(usuario, Papel.CORRETOR);
        String cpf = Textos.somenteDigitos(dados.cpf());
        if (repository.existsByCpf(cpf)) {
            throw new ConflitoException("CPF_JA_CADASTRADO", "Já existe um corretor com este CPF.");
        }
        if (repository.existsByCreciAndCreciUf(dados.creci().trim(), dados.creciUf())) {
            throw new ConflitoException("CRECI_JA_CADASTRADO", "Já existe um corretor com este CRECI.");
        }
        Corretor c = new Corretor();
        c.setUsuario(usuario);
        c.setNome(dados.nome().trim());
        c.setCpf(cpf);
        c.setTelefone(dados.telefone());
        c.setCreci(dados.creci().trim());
        c.setCreciUf(dados.creciUf());
        usuario.getPapeis().add(Papel.CORRETOR);
        if (usuario.getNome() == null) {
            usuario.setNome(c.getNome());
        }
        return repository.save(c);
    }

    /** O próprio corretor edita só telefone e disponibilidade. */
    @Transactional
    public void editarProprio(Long id, EditarCorretorRequest dados) {
        Corretor c = obter(id);
        if (dados.telefone() != null) {
            c.setTelefone(dados.telefone());
        }
        if (dados.disponivel() != null) {
            c.setDisponivel(dados.disponivel());
        }
    }

    /** Edição completa pelo admin, incluindo CPF e CRECI. */
    @Transactional
    public void editarPeloAdmin(Long id, PerfilCorretorRequest dados) {
        Corretor c = obter(id);
        String cpf = Textos.somenteDigitos(dados.cpf());
        String creci = dados.creci().trim();
        if (repository.existsByCpfAndIdNot(cpf, id)) {
            throw new ConflitoException("CPF_JA_CADASTRADO", "Já existe um corretor com este CPF.");
        }
        if (repository.existsByCreciAndCreciUfAndIdNot(creci, dados.creciUf(), id)) {
            throw new ConflitoException("CRECI_JA_CADASTRADO", "Já existe um corretor com este CRECI.");
        }
        c.setNome(dados.nome().trim());
        c.setTelefone(dados.telefone());
        c.setCreci(creci);
        c.setCreciUf(dados.creciUf());
        c.setCpf(cpf);
    }

    @Transactional(readOnly = true)
    public Corretor obter(Long id) {
        return repository.findById(id).orElseThrow(() -> new NaoEncontradoException("Corretor não encontrado."));
    }

    /** Corretor com conta ATIVA, para atribuições (imóvel, atendimento). */
    @Transactional(readOnly = true)
    public Corretor obterAtivo(Long id) {
        return repository.findById(id)
                .filter(c -> c.getUsuario().getStatus() == StatusConta.ATIVA)
                .orElseThrow(() -> new RegraNegocioException("CORRETOR_INVALIDO", "Corretor não encontrado ou inativo."));
    }

    @Transactional(readOnly = true)
    public Optional<CorretorResponse> perfil(Long id) {
        return repository.findById(id).map(mapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Optional<String> cpf(Long id) {
        return repository.findById(id).map(Corretor::getCpf);
    }
}
