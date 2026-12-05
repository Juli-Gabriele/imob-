import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';

import { ContatoWhatsapp, Papel } from '../../shared/models';
import { mensagemDeErro } from '../http/erros';
import { NotificationToastService } from './notification-toast.service';

const ROTULOS: Partial<Record<Papel, string>> = { CORRETOR: 'corretor', CLIENTE: 'cliente', PROPRIETARIO: 'proprietário' };

/**
 * Abre a conversa externa no WhatsApp com o contato que o backend devolve a partir das relações
 * gravadas (negociação ou imóvel). O link wa.me vem pronto da API: o front nunca o monta com
 * dados digitados, e sem telefone válido não há link, só a mensagem explicando o motivo.
 * O wa.me abre o aplicativo no celular e oferece o WhatsApp Web no computador.
 */
@Injectable({ providedIn: 'root' })
export class WhatsappService {
  private readonly toast = inject(NotificationToastService);
  private readonly document = inject(DOCUMENT);

  /** Busca os contatos e abre o do papel pedido. Resolve depois de abrir ou avisar. */
  async conversar(contatos: Observable<ContatoWhatsapp | ContatoWhatsapp[]>, papel: Papel): Promise<void> {
    const rotulo = ROTULOS[papel] ?? 'contato';
    let contato: ContatoWhatsapp | undefined;
    try {
      const resposta = await firstValueFrom(contatos);
      contato = (Array.isArray(resposta) ? resposta : [resposta]).find((c) => c.papel === papel);
    } catch (e) {
      this.toast.erro(mensagemDeErro(e, `Não foi possível obter o contato do ${rotulo}.`));
      return;
    }
    const nome = contato?.nome ? ` ${contato.nome}` : '';
    switch (contato?.situacao) {
      case 'DISPONIVEL':
        if (contato.link?.startsWith('https://wa.me/')) {
          this.abrir(contato.link);
          return;
        }
        break;
      case 'SEM_TELEFONE':
        this.toast.alerta(`O ${rotulo}${nome} não tem telefone cadastrado.`, 'WhatsApp indisponível');
        return;
      case 'TELEFONE_INVALIDO':
        this.toast.alerta(`O telefone cadastrado do ${rotulo}${nome} é inválido. Ele precisa atualizar o perfil.`, 'WhatsApp indisponível');
        return;
      case 'NAO_ASSOCIADO':
        this.toast.alerta(`Ainda não há ${rotulo} responsável associado.`, 'WhatsApp indisponível');
        return;
    }
    this.toast.alerta(`Nenhum ${rotulo} associado a este registro.`, 'WhatsApp indisponível');
  }

  /** Nova aba; se o navegador bloquear o pop-up, segue na mesma aba. */
  private abrir(link: string): void {
    const janela = this.document.defaultView?.open(link, '_blank');
    if (janela) {
      janela.opener = null;
    } else {
      this.document.location.assign(link);
    }
  }
}
