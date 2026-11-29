package com.vilka.api.config;

import com.vilka.api.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;

import java.util.Map;
import java.util.Set;

/**
 * Quién puede usar cada parte de la API. La identidad sale de la sesión del
 * servidor, nunca de un ID enviado por el navegador. Lo que no está en la lista
 * exige administrador: una ruta nueva queda protegida por defecto.
 */
@Component
public class AccesoInterceptor implements HandlerInterceptor {

    /** Atributo de sesión y de petición con el usuario autenticado. */
    public static final String ID_USUARIO = "idUsuario";

    private static final Set<String> PUBLICAS = Set.of(
            "/api/auth/login", "/api/auth/registro", "/api/auth/sesion", "/api/auth/logout",
            "/api/tienda/catalogo", "/api/tienda/productos", "/api/tienda/vendedores", "/api/tienda/ficha");

    private final AuthService auth;

    public AccesoInterceptor(AuthService auth) {
        this.auth = auth;
    }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
        if (!(handler instanceof HandlerMethod)) {
            return true;   // preflight de CORS o ruta inexistente
        }
        // El patrón que eligió Spring, no la URL cruda: no se puede disfrazar con %2F o ;x
        String patron = (String) req.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
        if (patron == null) {
            return "OPTIONS".equals(req.getMethod());   // respuesta automática de Spring, sin datos
        }
        if (!patron.startsWith("/api/") || PUBLICAS.contains(patron)) {
            return true;
        }

        HttpSession sesion = req.getSession(false);
        Integer id = sesion == null ? null : (Integer) sesion.getAttribute(ID_USUARIO);
        // El rol se consulta en cada petición: si cambia o se borra la cuenta, aplica de inmediato
        String rol = id == null ? AuthService.SIN_ROL : auth.detectarRol(id);
        if (AuthService.SIN_ROL.equals(rol)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Debes iniciar sesión");
        }

        String requerido = patron.startsWith("/api/tienda/") ? "CLIENTE"
                : patron.startsWith("/api/panel-vendedor/") ? "VENDEDOR"
                : "ADMINISTRADOR";
        if (!requerido.equals(rol)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tu cuenta no tiene permiso para esta operación");
        }

        // Rutas con el ID del dueño: solo las suyas
        String variable = switch (requerido) {
            case "CLIENTE" -> "idCliente";
            case "VENDEDOR" -> "idVendedor";
            default -> null;
        };
        @SuppressWarnings("unchecked")
        Map<String, String> variables =
                (Map<String, String>) req.getAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE);
        if (variable != null && variables != null && variables.containsKey(variable)
                && !variables.get(variable).equals(id.toString())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Solo puedes acceder a tu propia información");
        }

        req.setAttribute(ID_USUARIO, id);
        return true;
    }
}
