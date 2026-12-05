package io.github.imob.compatibilidade.model;

/** Critérios da compatibilidade com seus pesos padrão (seção 6.3). */
public enum Criterio {
    PRECO(25),
    LOCALIZACAO(25),
    TIPO(15),
    QUARTOS(10),
    CARACTERISTICAS(10),
    BANHEIROS(5),
    VAGAS(5),
    AREA(5);

    private final int pesoPadrao;

    Criterio(int pesoPadrao) {
        this.pesoPadrao = pesoPadrao;
    }

    public int pesoPadrao() {
        return pesoPadrao;
    }
}
