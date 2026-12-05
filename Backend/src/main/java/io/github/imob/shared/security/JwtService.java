package io.github.imob.shared.security;

import io.github.imob.usuario.model.Papel;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.Date;
import java.util.Optional;
import javax.crypto.SecretKey;

/**
 * Access token JWT assinado com HS256 (seção 4.1). Claims: sub, roles, iat, exp.
 * Nada de dados pessoais no token.
 */
@Service
public class JwtService {

    private final SecretKey chave;
    private final Duration validade;

    public JwtService(@Value("${imob.jwt.secret}") String segredoBase64,
                      @Value("${imob.jwt.access-minutes}") long minutos) {
        byte[] bytes = Decoders.BASE64.decode(segredoBase64);
        if (bytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET precisa ter no mínimo 32 bytes (256 bits) em Base64.");
        }
        this.chave = Keys.hmacShaKeyFor(bytes);
        this.validade = Duration.ofMinutes(minutos);
    }

    public String gerar(Long usuarioId, Collection<Papel> papeis) {
        Instant agora = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(usuarioId))
                .claim("roles", papeis.stream().map(Enum::name).sorted().toList())
                .issuedAt(Date.from(agora))
                .expiration(Date.from(agora.plus(validade)))
                .signWith(chave, Jwts.SIG.HS256)
                .compact();
    }

    public long validadeEmSegundos() {
        return validade.toSeconds();
    }

    /** Devolve o id do usuário se o token for válido e não expirado. */
    public Optional<Long> validar(String token) {
        try {
            Claims claims = Jwts.parser().verifyWith(chave).build().parseSignedClaims(token).getPayload();
            return Optional.of(Long.valueOf(claims.getSubject()));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
