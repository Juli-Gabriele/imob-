package io.github.imob.imovel.controller;

import io.github.imob.imovel.dto.ImovelDtos.DisponibilidadeRequest;
import io.github.imob.imovel.dto.ImovelDtos.FiltroBusca;
import io.github.imob.imovel.dto.ImovelDtos.ImagemRequest;
import io.github.imob.imovel.dto.ImovelDtos.ImagemResponse;
import io.github.imob.imovel.dto.ImovelDtos.ImovelDetalheResponse;
import io.github.imob.imovel.dto.ImovelDtos.ImovelRequest;
import io.github.imob.imovel.dto.ImovelDtos.ImovelResumoResponse;
import io.github.imob.imovel.dto.ImovelDtos.MotivoRequest;
import io.github.imob.imovel.service.ImagemService;
import io.github.imob.imovel.service.ImovelService;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import io.github.imob.shared.web.Requisicoes;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.time.Duration;
import java.util.List;

@Tag(name = "Imóveis")
@RestController
@RequestMapping("/api/v1/properties")
@RequiredArgsConstructor
public class ImovelController {

    private final ImovelService service;
    private final ImagemService imagens;

    /** Busca pública. Ordenação: {@code sort=publicadoEm|preco|areaTotal,asc|desc}. */
    @GetMapping
    public PageResponse<ImovelResumoResponse> buscar(@ModelAttribute FiltroBusca filtro, Pageable pageable) {
        return service.buscar(filtro, pageable);
    }

    @GetMapping("/{id}")
    public ImovelDetalheResponse detalhe(@PathVariable Long id, @AuthenticationPrincipal UsuarioLogado usuario,
                                         HttpServletRequest request) {
        return service.detalhe(id, usuario, Requisicoes.ip(request));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CORRETOR','ADMIN')")
    public ResponseEntity<ImovelDetalheResponse> criar(@AuthenticationPrincipal UsuarioLogado usuario,
                                                       @Valid @RequestBody ImovelRequest req) {
        ImovelDetalheResponse criado = service.criar(usuario, req);
        var location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(criado.id()).toUri();
        return ResponseEntity.created(location).body(criado);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CORRETOR','ADMIN')")
    public ImovelDetalheResponse editar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                        @Valid @RequestBody ImovelRequest req) {
        return service.editar(usuario, id, req);
    }

    @PostMapping("/{id}/submit")
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CORRETOR')")
    public ImovelDetalheResponse submeter(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.submeter(usuario, id);
    }

    /** O corretor responsável aprova o anúncio e ele é publicado. */
    @PatchMapping("/{id}/approve")
    @PreAuthorize("hasRole('CORRETOR')")
    public ImovelDetalheResponse aprovar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.aprovarPeloCorretor(usuario, id);
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasRole('CORRETOR')")
    public ImovelDetalheResponse rejeitar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                          @Valid @RequestBody MotivoRequest req) {
        return service.rejeitarPeloCorretor(usuario, id, req.motivo());
    }

    @PostMapping("/{id}/withdraw")
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CORRETOR','ADMIN')")
    public ImovelDetalheResponse retirar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.retirar(usuario, id);
    }

    @PatchMapping("/{id}/availability")
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CORRETOR','ADMIN')")
    public ImovelDetalheResponse disponibilidade(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                                 @Valid @RequestBody DisponibilidadeRequest req) {
        return service.mudarDisponibilidade(usuario, id, req);
    }

    @PostMapping(value = "/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CORRETOR','ADMIN')")
    public ResponseEntity<ImagemResponse> enviarImagem(@AuthenticationPrincipal UsuarioLogado usuario,
                                                       @PathVariable Long id,
                                                       @RequestPart("arquivo") MultipartFile arquivo) {
        ImagemResponse img = imagens.enviar(usuario, id, arquivo);
        var location = ServletUriComponentsBuilder.fromCurrentContextPath().path(img.url()).build().toUri();
        return ResponseEntity.created(location).body(img);
    }

    @PatchMapping("/{id}/images/{imageId}")
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CORRETOR','ADMIN')")
    public List<ImagemResponse> atualizarImagem(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                                @PathVariable Long imageId, @Valid @RequestBody ImagemRequest req) {
        return imagens.atualizar(usuario, id, imageId, req);
    }

    @DeleteMapping("/{id}/images/{imageId}")
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CORRETOR','ADMIN')")
    public ResponseEntity<Void> removerImagem(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                              @PathVariable Long imageId) {
        imagens.remover(usuario, id, imageId);
        return ResponseEntity.noContent().build();
    }

    /** Arquivo da imagem (necessário para o Angular exibir a galeria; ver docs/decisoes.md). */
    @GetMapping("/{id}/images/{imageId}/file")
    public ResponseEntity<org.springframework.core.io.Resource> arquivo(@AuthenticationPrincipal UsuarioLogado usuario,
                                                                        @PathVariable Long id,
                                                                        @PathVariable Long imageId) {
        ImagemService.Arquivo a = imagens.arquivo(usuario, id, imageId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(a.mime()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePublic())
                .header("X-Content-Type-Options", "nosniff")
                .body(a.recurso());
    }
}
