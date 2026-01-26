import { Test, TestingModule } from '@nestjs/testing';
import { CqrsModule } from '@nestjs/cqrs';

import * as dbHandler from './src/db_handler';
import { UsersModule } from '@app/users/users_module';
import { AgreementsModule } from '@app/agreements/agreements_module';
import { KeyCodesModule } from '@app/key_codes/key_codes_module';
import { KindergartenModule } from '@app/kindergartens/kindergarten_module';
import { NewslettersModule } from '@app/newsletters/newsletters_module';
import { CreateKeyCodeHandler } from '@app/key_codes/domain/commands/handlers';
import { CreateUserHandler } from '@app/users/domain/commands/handlers';
import { NotificationsModule } from '@app/notifications/notifications.module';
import { ArticlesModule } from '@app/articles/articles_module';
import { AssessmentModule } from '@app/assessment/assessment_module';

expect.extend({
  async toHaveValidationError(received, error): Promise<any> {
    try {
      await received;
    } catch (e) {
      if (
        e.find(
          (err: {
            constraints: { [s: string]: unknown } | ArrayLike<unknown>;
          }) =>
            Object.values(err.constraints).find(
              errMessage => errMessage === error,
            ),
        )
      ) {
        return {
          pass: true,
        };
      } else {
        return { pass: false, message: () => 'There is no such error' };
      }
    }
    if (!received.rejects) {
      return { pass: false, message: () => 'Response should be rejected' };
    }
  },

  toHaveValidationErrorSync(received, error): any {
    try {
      received();
    } catch (e) {
      if (
        e.find(err =>
          Object.values(err.constraints).find(
            errMessage => errMessage === error,
          ),
        )
      ) {
        return {
          pass: true,
        };
      } else {
        return { pass: false, message: () => 'There is no such error' };
      }
    }
    if (!received.rejects) {
      return { pass: false, message: () => 'Response should be rejected' };
    }
  },
});

async function setup() {
  const module = await Test.createTestingModule({
    imports: [
      dbHandler.rootMongooseTestModule(),
      AgreementsModule,
      ArticlesModule,
      AssessmentModule,
      CqrsModule,
      KeyCodesModule,
      KindergartenModule,
      NewslettersModule,
      NotificationsModule,
      UsersModule,
    ],
    providers: [CreateKeyCodeHandler, CreateUserHandler],
  }).compile();

  await module.init();

  return module;
}

let app: TestingModule;

beforeAll(async () => {
  app = await setup();
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  await dbHandler.clearDatabase();
});

export function getApp(): TestingModule {
  return app;
}
