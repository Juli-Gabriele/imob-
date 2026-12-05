package io.github.imob.mensagem.model;

import io.github.imob.atendimento.model.Atendimento;
import io.github.imob.cliente.model.Cliente;
import io.github.imob.corretor.model.Corretor;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.shared.persistence.EntidadeBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

/** Conversa entre cliente e corretor, opcionalmente sobre um imóvel (seção 4.6). */
@Getter
@Setter
@Entity
@Table(name = "conversa")
public class Conversa extends EntidadeBase {

    public enum Status { ABERTA, ARQUIVADA }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    /** Pode ser nulo até a atribuição de um corretor. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "corretor_id")
    private Corretor corretor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "imovel_id")
    private Imovel imovel;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "atendimento_id", nullable = false)
    private Atendimento atendimento;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private Status status = Status.ABERTA;

    @Column(name = "ultima_mensagem_em")
    private Instant ultimaMensagemEm;

    public Long clienteId() {
        return cliente.getId();
    }

    public Long corretorId() {
        return corretor == null ? null : corretor.getId();
    }

    public boolean participante(Long usuarioId) {
        return usuarioId.equals(clienteId()) || usuarioId.equals(corretorId());
    }
}
