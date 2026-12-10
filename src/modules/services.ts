import { databasePort, eventBus } from '../infrastructure/app-container';
import { AssetsService } from './assets/assets.service';
import { BudgetingService } from './budgeting/budgeting.service';
import { CategoriesService } from './categories/categories.service';
import { DebtCreditService } from './debt-credit/debt-credit.service';
import { GamificationService } from './gamification/gamification.service';
import { PaymentSchedulingService } from './payment-scheduling/payment-scheduling.service';
import { SavingJarService } from './saving-jar/saving-jar.service';
import { TransactionsService } from './transactions/transactions.service';

export const assetsService = new AssetsService(databasePort, eventBus);
export const categoriesService = new CategoriesService(databasePort);
export const transactionsService = new TransactionsService(databasePort, eventBus);
export const budgetingService = new BudgetingService(databasePort);
export const savingJarService = new SavingJarService(databasePort, transactionsService, eventBus);
export const debtCreditService = new DebtCreditService(databasePort, transactionsService, eventBus);
export const paymentSchedulingService = new PaymentSchedulingService(databasePort, transactionsService);
export const gamificationService = new GamificationService(databasePort);
