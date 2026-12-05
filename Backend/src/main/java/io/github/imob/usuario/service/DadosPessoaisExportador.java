package io.github.imob.usuario.service;

/**
 * Cada módulo que guarda dados do usuário contribui com uma seção na exportação LGPD
 * (seção 4.11), sem que o módulo de usuário dependa dos outros.
 */
public interface DadosPessoaisExportador {

    String secao();

    Object exportar(Long usuarioId);
}
