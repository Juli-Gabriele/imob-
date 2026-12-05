package io.github.imob.proprietario.mapper;

import io.github.imob.proprietario.dto.ProprietarioDtos.ProprietarioResponse;
import io.github.imob.proprietario.model.Proprietario;
import org.mapstruct.Mapper;

@Mapper
public interface ProprietarioMapper {

    ProprietarioResponse toResponse(Proprietario proprietario);
}
