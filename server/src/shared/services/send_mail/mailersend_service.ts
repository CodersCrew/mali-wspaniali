import { Injectable } from '@nestjs/common';
import {
  MailOptions,
  Sendable,
} from '../../../shared/services/send_mail/send_mail';
import { MailerSend, EmailParams, Sender, Recipient } from 'mailersend';
import * as process from 'process';

@Injectable()
export class MailersendProvider implements Sendable {
  private readonly bccsPerEmail = 10; // 10 emails per request for Trial and Hobby;
  private readonly emailsPerRequest = 500; // bulk emails: 5 emails per request for Trial, 500 for Hobby
  // private readonly requestsPerMinute = 10; // 10 requests per minute for Trial and Hobby
  private readonly chunkSize = this.bccsPerEmail * this.emailsPerRequest;

  async send(options: MailOptions): Promise<string[]> {
    const { bcc } = options;
    const errors: string[] = [];

    for (let i = 0; i < bcc.length; i += this.chunkSize) {
      const chunk = bcc.slice(i, i + this.chunkSize);
      const chunkErrors = await this.sendChunk({ ...options, bcc: chunk });
      errors.push(...chunkErrors);
    }

    return errors;
  }

  private async sendChunk({
    from,
    bcc,
    subject,
    text,
    html,
  }: MailOptions): Promise<string[]> {
    const mailerSend = new MailerSend({
      apiKey: process.env.MAILERSEND_API_TOKEN,
    });

    const errors: string[] = [];
    const bulkEmails: EmailParams[] = [];

    for (let i = 0; i < bcc.length; i += this.bccsPerEmail) {
      const chunk = bcc.slice(i, i + this.bccsPerEmail);

      const recipientTo = [
        new Recipient(
          chunk.length > 1 ? process.env.MAILERSEND_SENDER : chunk[0],
        ),
      ];
      const recipients = chunk
        .filter(recipient => recipient !== recipientTo[0].email)
        .map(recipient => new Recipient(recipient));

      const emailParams = new EmailParams()
        .setFrom(new Sender(from))
        .setTo(recipientTo)
        .setBcc(recipients)
        .setSubject(subject)
        .setHtml(html)
        .setText(text);

      bulkEmails.push(emailParams);
    }

    try {
      const result = await mailerSend.email.sendBulk(bulkEmails);
      console.log(result);
    } catch (error) {
      console.error(error);
      errors.push(error.message);
    }

    return errors;
  }
}
