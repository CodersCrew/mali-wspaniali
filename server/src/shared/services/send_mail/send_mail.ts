import { Injectable } from '@nestjs/common';
import { FreshmailProvider } from './freshmail_service';

import { SandboxProvider } from './nodemailer_provider';
import { MailersendProvider } from './mailersend_service';

export interface MailOptions {
  from: string;
  bcc: string[];
  subject: string;
  text: string;
  html: string;
}

export interface Sendable {
  send(options: MailOptions): void;
}

@Injectable()
export class SendMail {
  constructor(
    private sandboxProvider: SandboxProvider,
    private readonly freshmailService: FreshmailProvider,
    private readonly mailersendProvider: MailersendProvider,
  ) {}

  async send(options: MailOptions): Promise<string[]> {
    if (process.env.IS_PRODUCTION_MAIL === 'true') {
      // return await this.freshmailService.send(options);
      return await this.mailersendProvider.send(options);
    }

    // await this.sandboxProvider.send(options);
    // console.log('Emails processed:', options.bcc.length);
    //
    // return [];
    return await this.mailersendProvider.send(options);
  }
}
