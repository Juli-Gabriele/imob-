package io.github.imob.proprietario.service;

import io.github.imob.proprietario.dto.ProprietarioDtos.EditarProprietarioRequest;
import io.github.imob.proprietario.dto.ProprietarioDtos.PerfilProprietarioRequest;
import io.github.imob.proprietario.dto.ProprietarioDtos.ProprietarioResponse;
import io.github.imob.proprietario.mapper.ProprietarioMapper;
import io.github.imob.proprietario.model.Proprietario;
import io.github.imob.proprietario.repository.ProprietarioRepository;
import io.github.imob.shared.audit.service.AuditoriaService;
import io.github.imob.shared.exception.ConflitoException;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.persistence.Textos;
import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.model.Usuario;
import io.github.imob.usuario.service.PapelRegras;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ProprietarioService {

    private static final String ANONIMO = "Usuário anonimizado";

    private final ProprietarioRepository repository;
    private final ProprietarioMapper mapper;
    private final AuditoriaService auditoria;

    /** Cria o perfil e adiciona o papel PROPRIETARIO. PF exige CPF; PJ exige CNPJ. */
    @Transactional
    public Proprietario criar(Usuario usuario, PerfilProprietarioRequest dados) {
        PapelRegras.validarNovoPapel(usuario, Papel.PROPRIETARIO);
        String cpf = digitosOuNulo(dados.cpf());
        String cnpj = digitosOuNulo(dados.cnpj());
        if (dados.tipoPessoa() == Proprietario.TipoPessoa.PF) {
            if (cpf == null) {
                throw new RegraNegocioException("VALIDACAO", "Pessoa física exige CPF.");
            }
            cnpj = null;
            if (repository.existsByCpf(cpf)) {
                throw new ConflitoException("CPF_JA_CADASTRADO", "Já existe um proprietário com este CPF.");
            }
        } else {
            if (cnpj == null) {
                throw new RegraNegocioException("VALIDACAO", "Pessoa jurídica exige CNPJ.");
            }
            cpf = null;
            if (repository.existsByCnpj(cnpj)) {
                throw new ConflitoException("CNPJ_JA_CADASTRADO", "Já existe um proprietário com este CNPJ.");
            }
        }
        Proprietario p = new Proprietario();
        p.setUsuario(usuario);
        p.setTipoPessoa(dados.tipoPessoa());
        p.setNomeRazao(dados.nomeRazao().trim());
        p.setCpf(cpf);
        p.setCnpj(cnpj);
        p.setTelefone(dados.telefone());
        p.setEnderecoContato(dados.enderecoContato());
        usuario.getPapeis().add(Papel.PROPRIETARIO);
        if (usuario.getNome() == null) {
            usuario.setNome(p.getNomeRazao());
        }
        return repository.save(p);
    }

    @Transactional
    public void editar(Long id, EditarProprietarioRequest dados) {
        Proprietario p = obter(id);
        p.setNomeRazao(dados.nomeRazao().trim());
        p.setTelefone(dados.telefone());
        p.setEnderecoContato(dados.enderecoContato());
    }

    /** Verificação pelo admin: só proprietário VERIFICADO tem imóvel aprovado (RN07). */
    @Transactional
    public ProprietarioResponse verificar(Long adminId, Long id, Proprietario.Verificacao verificacao) {
        Proprietario p = obter(id);
        p.setVerificacao(verificacao);
        auditoria.registrar(adminId, "PROPRIETARIO_VERIFICACAO", "proprietario", id, Map.of("verificacao", verificacao));
        return mapper.toResponse(p);
    }

    @Transactional
    public void anonimizar(Long id) {
        repository.findById(id).ifPresent(p -> {
            p.setNomeRazao(ANONIMO);
            p.setTelefone(null);
            p.setEnderecoContato(null);
            p.setCpf(null);
            p.setCnpj(null);
        });
    }

    @Transactional(readOnly = true)
    public Proprietario obter(Long id) {
        return repository.findById(id).orElseThrow(() -> new NaoEncontradoException("Proprietário não encontrado."));
    }

    @Transactional(readOnly = true)
    public Optional<Proprietario> buscar(Long id) {
        return repository.findById(id);
    }

    @Transactional(readOnly = true)
    public Optional<ProprietarioResponse> perfil(Long id) {
        return repository.findById(id).map(mapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Optional<String> cpf(Long id) {
        return repository.findById(id).map(Proprietario::getCpf);
    }

    private static String digitosOuNulo(String s) {
        return s == null || s.isBlank() ? null : Textos.somenteDigitos(s);
    }
}
