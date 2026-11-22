package com.vilka.api.controller;

import com.vilka.api.model.Pago;
import com.vilka.api.repository.PagoRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/pagos")
public class PagoController extends SimpleCrudController<Pago> {

    public PagoController(PagoRepository repo) {
        super(repo, "el pago", true, "idPago");
    }

    @Override
    protected Integer idDe(Pago e) { return e.getIdPago(); }

    @Override
    protected void limpiarId(Pago e) { e.setIdPago(null); }
}
