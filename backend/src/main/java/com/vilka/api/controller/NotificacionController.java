package com.vilka.api.controller;

import com.vilka.api.model.Notificacion;
import com.vilka.api.repository.NotificacionRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notificaciones")
public class NotificacionController extends SimpleCrudController<Notificacion> {

    public NotificacionController(NotificacionRepository repo) {
        super(repo, "la notificación", true, "idNotificacion");
    }

    @Override
    protected Integer idDe(Notificacion e) { return e.getIdNotificacion(); }

    @Override
    protected void limpiarId(Notificacion e) { e.setIdNotificacion(null); }
}
