package io.github.imob.corretor.mapper;

import io.github.imob.corretor.dto.CorretorDtos.CorretorResponse;
import io.github.imob.corretor.model.Corretor;
import org.mapstruct.Mapper;

@Mapper
public interface CorretorMapper {

    CorretorResponse toResponse(Corretor corretor);
}
