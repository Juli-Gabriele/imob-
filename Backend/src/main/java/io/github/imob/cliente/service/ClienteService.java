package io.github.imob.cliente.service;

import io.github.imob.cliente.dto.ClienteDtos.ClienteResponse;
import io.github.imob.cliente.dto.ClienteDtos.PerfilClienteRequest;
import io.github.imob.cliente.mapper.ClienteMapper;
import io.github.imob.cliente.model.Cliente;
import io.github.imob.cliente.repository.ClienteRepository;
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

import java.time.LocalDate;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ClienteService {

    private static final String ANONIMO = "Usuário anonimizado";

    private final ClienteRepository repository;
    private final ClienteMapper mapper;

    /** Cria o perfil e adiciona o papel CLIENTE à conta (RN01 e RN03). */
    @Transactional
    public Cliente criar(Usuario usuario, PerfilClienteRequest dados) {
        PapelRegras.validarNovoPapel(usuario, Papel.CLIENTE);
        String cpf = cpfOuNulo(dados.cpf());
        if (cpf != null && repository.existsByCpf(cpf)) {
            throw new ConflitoException("CPF_JA_CADASTRADO", "Já existe um cliente com este CPF.");
        }
        Cliente cliente = new Cliente();
        cliente.setUsuario(usuario);
        cliente.setNome(dados.nome().trim());
        cliente.setCpf(cpf);
        cliente.setTelefone(dados.telefone());
        cliente.setDataNascimento(dados.dataNascimento());
        cliente.setFotoUrl(dados.fotoUrl());
        usuario.getPapeis().add(Papel.CLIENTE);
        if (usuario.getNome() == null) {
            usuario.setNome(cliente.getNome());
        }
        return repository.save(cliente);
    }

    /** Edição pelo próprio cliente. O CPF pode ser informado uma vez e depois não muda. */
    @Transactional
    public void editar(Long id, PerfilClienteRequest dados) {
        Cliente c = obter(id);
        c.setNome(dados.nome().trim());
        c.setTelefone(dados.telefone());
        c.setDataNascimento(dados.dataNascimento());
        c.setFotoUrl(dados.fotoUrl());
        String cpf = cpfOuNulo(dados.cpf());
        if (cpf != null && !cpf.equals(c.getCpf())) {
            if (c.getCpf() != null) {
                throw new RegraNegocioException("CPF_IMUTAVEL", "O CPF já cadastrado não pode ser alterado.");
            }
            if (repository.existsByCpfAndIdNot(cpf, id)) {
                throw new ConflitoException("CPF_JA_CADASTRADO", "Já existe um cliente com este CPF.");
            }
            c.setCpf(cpf);
        }
    }

    /** Dados que o corretor vinculado pode atualizar. */
    @Transactional
    public Cliente atualizarPeloCorretor(Long id, String nome, String telefone, LocalDate dataNascimento) {
        Cliente c = obter(id);
        c.setNome(nome.trim());
        c.setTelefone(telefone);
        c.setDataNascimento(dataNascimento);
        return c;
    }

    /** Exclusão LGPD: substitui os dados pessoais (seção 4.11). */
    @Transactional
    public void anonimizar(Long id) {
        repository.findById(id).ifPresent(c -> {
            c.setNome(ANONIMO);
            c.setCpf(null);
            c.setTelefone(null);
            c.setFotoUrl(null);
            c.setDataNascimento(null);
        });
    }

    @Transactional(readOnly = true)
    public Cliente obter(Long id) {
        return repository.findById(id).orElseThrow(() -> new NaoEncontradoException("Cliente não encontrado."));
    }

    @Transactional(readOnly = true)
    public Optional<ClienteResponse> perfil(Long id) {
        return repository.findById(id).map(mapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Optional<String> cpf(Long id) {
        return repository.findById(id).map(Cliente::getCpf);
    }

    @Transactional(readOnly = true)
    public boolean existeCpf(String cpf) {
        return repository.existsByCpf(Textos.somenteDigitos(cpf));
    }

    private static String cpfOuNulo(String cpf) {
        return cpf == null || cpf.isBlank() ? null : Textos.somenteDigitos(cpf);
    }
}
