package com.vilka.api.dto;

public class AuthDtos {

    public static class LoginRequest {
        public String correo;
        public String contrasenia;
    }

    public static class RegistroRequest {
        public String nombre;
        public String correo;
        public String contrasenia;
        public String telefono;
        public String rol; // "CLIENTE" o "VENDEDOR"
        public String direccionEnvio; // Obligatorio si rol == CLIENTE
    }

    public static class AuthResponse {
        public Integer idUsuario;
        public String nombre;
        public String correo;
        public String rol;
        public Integer idCarritoActivo;
        public String mensaje;

        public AuthResponse(Integer idUsuario, String nombre, String correo,
                            String rol, Integer idCarritoActivo, String mensaje) {
            this.idUsuario = idUsuario;
            this.nombre = nombre;
            this.correo = correo;
            this.rol = rol;
            this.idCarritoActivo = idCarritoActivo;
            this.mensaje = mensaje;
        }
    }
}