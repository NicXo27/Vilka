package com.vilka.api.controller;

import com.vilka.api.config.AccesoInterceptor;
import com.vilka.api.dto.AuthDtos.*;
import com.vilka.api.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request, HttpServletRequest http) {
        return ResponseEntity.ok(abrirSesion(authService.login(request), http));
    }

    @PostMapping("/registro")
    public ResponseEntity<AuthResponse> registro(@RequestBody RegistroRequest request, HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED).body(abrirSesion(authService.registrar(request), http));
    }

    /** Usuario de la sesión actual, o 204 si no hay sesión. */
    @GetMapping("/sesion")
    public ResponseEntity<AuthResponse> sesion(HttpServletRequest http) {
        HttpSession s = http.getSession(false);
        Integer id = s == null ? null : (Integer) s.getAttribute(AccesoInterceptor.ID_USUARIO);
        return authService.sesion(id).map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest http) {
        HttpSession s = http.getSession(false);
        if (s != null) s.invalidate();
    }

    /** Siempre una sesión nueva: un identificador anterior al login no sirve después (fijación de sesión). */
    private AuthResponse abrirSesion(AuthResponse usuario, HttpServletRequest http) {
        logout(http);
        http.getSession(true).setAttribute(AccesoInterceptor.ID_USUARIO, usuario.idUsuario);
        return usuario;
    }
}