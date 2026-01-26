import * as nodemailer from 'nodemailer';
import { Injectable } from '@nestjs/common';

import { Sendable } from './send_mail';

@Injectable()
export class SandboxProvider implements Sendable {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: process.env.ETHEREAL_USER,
        pass: process.env.ETHEREAL_PASS,
      },
    });
  }

  send(options: {
    from: string;
    bcc: string[];
    subject: string;
    text: string;
    html: string;
  }): void {
    this.transporter.sendMail(options);
  }
}
