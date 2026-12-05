package io.github.imob.auth.controller;

import io.github.imob.auth.dto.AuthDtos.AtivarContaRequest;
import io.github.imob.auth.dto.AuthDtos.EsqueciSenhaRequest;
import io.github.imob.auth.dto.AuthDtos.LoginRequest;
import io.github.imob.auth.dto.AuthDtos.RedefinirSenhaRequest;
import io.github.imob.auth.dto.AuthDtos.RegistroRequest;
import io.github.imob.auth.dto.AuthDtos.TokenResponse;
import io.github.imob.auth.service.AuthService;
import io.github.imob.usuario.dto.UsuarioDtos.ContaResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

/**
 * Autenticação (seção 11.1). O refresh token vai só em cookie HttpOnly, Secure,
 * SameSite=Strict, com path /api/v1/auth; o access token vai no corpo.
 */
@Tag(name = "Autenticação")
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    public static final String COOKIE = "imob_refresh";
    private static final String COOKIE_PATH = "/api/v1/auth";

    private final AuthService service;

    @Value("${imob.cookie.secure:true}")
    private boolean cookieSeguro;

    @PostMapping("/register")
    public ResponseEntity<ContaResponse> registrar(@Valid @RequestBody RegistroRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.registrar(req));
    }

    @PostMapping("/login")
    public ResponseEntity<TokenResponse> login(@Valid @RequestBody LoginRequest req) {
        return comSessao(service.login(req));
    }

    @PostMapping("/refresh")
    public ResponseEntity<TokenResponse> refresh(@CookieValue(name = COOKIE, required = false) String refreshToken) {
        return comSessao(service.refresh(refreshToken));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@CookieValue(name = COOKIE, required = false) String refreshToken) {
        service.logout(refreshToken);
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO)).build();
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Void> esqueciSenha(@Valid @RequestBody EsqueciSenhaRequest req) {
        service.esqueciSenha(req.email());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Void> redefinirSenha(@Valid @RequestBody RedefinirSenhaRequest req) {
        service.redefinirSenha(req);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/activate")
    public ContaResponse ativar(@Valid @RequestBody AtivarContaRequest req) {
        return service.ativar(req);
    }

    private ResponseEntity<TokenResponse> comSessao(AuthService.Sessao s) {
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie(s.refreshToken(), Duration.ofDays(service.diasRefresh())))
                .body(new TokenResponse(s.accessToken(), "Bearer", s.expiresIn(), s.conta()));
    }

    private String cookie(String valor, Duration maxAge) {
        return ResponseCookie.from(COOKIE, valor)
                .httpOnly(true)
                .secure(cookieSeguro)
                .sameSite("Strict")
                .path(COOKIE_PATH)
                .maxAge(maxAge)
                .build()
                .toString();
    }
}
