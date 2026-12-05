package io.github.imob.shared.mail;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * E-mail só para cadastro, convite de lead e recuperação de senha (seção 4.10).
 * Sem SMTP configurado (dev), o conteúdo é apenas registrado no log.
 */
@Slf4j
@Service
public class EmailService {

    private final ObjectProvider<JavaMailSender> mailSender;
    private final String remetente;
    private final String frontendUrl;
    private final boolean smtpConfigurado;

    public EmailService(ObjectProvider<JavaMailSender> mailSender,
                        @Value("${imob.mail.from}") String remetente,
                        @Value("${imob.frontend-url}") String frontendUrl,
                        @Value("${spring.mail.host:}") String host) {
        this.mailSender = mailSender;
        this.remetente = remetente;
        this.frontendUrl = frontendUrl;
        this.smtpConfigurado = !host.isBlank();
    }

    public void boasVindas(String para, String nome) {
        enviar(para, "Bem-vindo ao Imob+",
                "Olá, " + nome + "!\n\nSua conta no Imob+ foi criada. Acesse: " + frontendUrl);
    }

    public void conviteLead(String para, String nome, String token) {
        enviar(para, "Convite para o Imob+",
                "Olá, " + nome + "!\n\nUm corretor cadastrou você no Imob+. Defina sua senha em até 72 horas:\n"
                        + frontendUrl + "/ativar-conta?token=" + token);
    }

    public void recuperacaoSenha(String para, String token) {
        enviar(para, "Redefinição de senha do Imob+",
                "Recebemos um pedido para redefinir sua senha. O link vale por 30 minutos:\n"
                        + frontendUrl + "/redefinir-senha?token=" + token
                        + "\n\nSe não foi você, ignore este e-mail.");
    }

    private void enviar(String para, String assunto, String texto) {
        JavaMailSender sender = smtpConfigurado ? mailSender.getIfAvailable() : null;
        if (sender == null) {
            log.info("[e-mail não enviado: SMTP não configurado] para={} assunto={}\n{}", para, assunto, texto);
            return;
        }
        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setFrom(remetente);
        msg.setTo(para);
        msg.setSubject(assunto);
        msg.setText(texto);
        try {
            sender.send(msg);
        } catch (MailException e) {
            log.error("Falha ao enviar e-mail '{}' para {}", assunto, para, e);
        }
    }
}
