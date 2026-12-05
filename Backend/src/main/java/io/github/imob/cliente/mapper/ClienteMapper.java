package io.github.imob.cliente.mapper;

import io.github.imob.cliente.dto.ClienteDtos.ClienteResponse;
import io.github.imob.cliente.model.Cliente;
import org.mapstruct.Mapper;

@Mapper
public interface ClienteMapper {

    ClienteResponse toResponse(Cliente cliente);
}
