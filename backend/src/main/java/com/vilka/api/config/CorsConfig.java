package com.vilka.api.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Permite que el frontend de React (Vite, puerto 5173) llame a la API
 * directamente, sin pasar por el proxy de Vite, y aplica los permisos por rol.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    private final AccesoInterceptor acceso;

    public CorsConfig(AccesoInterceptor acceso) {
        this.acceso = acceso;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(acceso);
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:5173", "http://127.0.0.1:5173")
                .allowedMethods("GET", "POST", "PUT", "DELETE");
    }
}
