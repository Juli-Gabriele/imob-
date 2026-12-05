package io.github.imob.auth.service;

import io.github.imob.shared.security.Hashes;

import java.security.SecureRandom;
import java.util.Base64;

/** Geração de tokens opacos e hash SHA-256 (só o hash vai para o banco). */
public final class Tokens {

    private static final SecureRandom RANDOM = new SecureRandom();

    private Tokens() {
    }

    public static String novo() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String hash(String token) {
        return Hashes.sha256(token);
    }
}
