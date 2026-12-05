package io.github.imob.shared.storage;

import org.springframework.core.io.Resource;

import java.io.InputStream;

/** Armazenamento de arquivos. Hoje em disco local; trocável por S3 depois (seção 1.1). */
public interface StorageService {

    /** Salva o conteúdo com um nome gerado pelo sistema e devolve o caminho relativo. */
    String salvar(InputStream conteudo, String extensao);

    Resource carregar(String caminho);

    void remover(String caminho);
}
