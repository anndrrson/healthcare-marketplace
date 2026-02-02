import { factoringService } from '../services/factoringService.js';
import { invoiceService } from '../services/invoiceService.js';
import { InvoiceFactoring } from '../types/index.js';
import { logger } from '../utils/logger.js';

// Lending vault address - should be configured via environment
// Reserved for blockchain settlement integration
const _LENDING_VAULT_ADDRESS = process.env.LENDING_VAULT_ADDRESS || 'LENDING_VAULT_PLACEHOLDER';
export { _LENDING_VAULT_ADDRESS as LENDING_VAULT_ADDRESS };

export interface SettlementResult {
  settled: boolean;
  factoringId: string;
  invoiceId: string;
  paymentAmount: number;
  advanceRepaid: number;
  feeCollected: number;
  excessAmount: number;
  remaining?: number;
}

/**
 * Settle a factored invoice after payment is received
 */
export async function settleFactoring(
  invoiceId: string,
  paymentSignature: string,
  paymentAmount: number
): Promise<SettlementResult> {
  const factoring = await factoringService.getFactoringByInvoiceId(invoiceId);

  if (!factoring) {
    throw new Error(`No factoring record found for invoice ${invoiceId}`);
  }

  if (factoring.status !== 'disbursed') {
    throw new Error(`Factoring is not in disbursed status: ${factoring.status}`);
  }

  const totalDue = factoring.advance_amount + factoring.fee_amount +
    (factoring.collection_fee_amount || 0);

  const result: SettlementResult = {
    settled: false,
    factoringId: factoring.id,
    invoiceId,
    paymentAmount,
    advanceRepaid: 0,
    feeCollected: 0,
    excessAmount: 0,
  };

  if (paymentAmount < totalDue) {
    // Partial payment - record but don't fully settle
    await factoringService.recordRepayment(factoring.id, paymentAmount, paymentSignature);

    result.remaining = totalDue - paymentAmount;
    result.advanceRepaid = Math.min(paymentAmount, factoring.advance_amount);
    result.feeCollected = Math.max(0, paymentAmount - factoring.advance_amount);

    logger.info({
      factoringId: factoring.id,
      paymentAmount,
      remaining: result.remaining,
    }, 'Partial factoring payment recorded');

    return result;
  }

  // Full settlement
  result.settled = true;
  result.advanceRepaid = factoring.advance_amount;
  result.feeCollected = factoring.fee_amount + (factoring.collection_fee_amount || 0);
  result.excessAmount = paymentAmount - totalDue;

  // Record full repayment
  await factoringService.recordRepayment(factoring.id, paymentAmount, paymentSignature);

  // In a real implementation, this would:
  // 1. Call orni-lending repay instruction to settle the loan
  // 2. Transfer excess to creator's wallet

  if (result.excessAmount > 0) {
    logger.info({
      factoringId: factoring.id,
      excess: result.excessAmount,
      userId: factoring.user_id,
    }, 'Excess payment to be transferred to creator');

    // TODO: Implement actual transfer of excess to creator
    await transferExcessToCreator(factoring.user_id, result.excessAmount);
  }

  // Update Orni Score for on-time settlement
  const daysLate = factoring.days_overdue || 0;
  if (daysLate === 0) {
    await updateOrniScore(factoring.user_id, 'FACTORING_SETTLED_ON_TIME', 10);
  } else if (daysLate <= 30) {
    await updateOrniScore(factoring.user_id, 'FACTORING_SETTLED_LATE', 0);
  }

  logger.info({
    factoringId: factoring.id,
    invoiceId,
    totalRepaid: paymentAmount,
  }, 'Factoring fully settled');

  return result;
}

/**
 * Transfer excess payment amount to invoice creator
 */
async function transferExcessToCreator(userId: string, amount: number): Promise<void> {
  // In a real implementation, this would:
  // 1. Look up user's wallet address
  // 2. Create and execute a transfer transaction

  logger.info({
    userId,
    amount,
  }, 'Transferring excess to creator (placeholder)');

  // Placeholder - actual implementation would use Solana SDK
}

/**
 * Update Orni Score based on factoring event
 */
async function updateOrniScore(
  userId: string,
  event: string,
  pointsDelta: number
): Promise<void> {
  // In a real implementation, this would:
  // 1. Call orni-score program to update score
  // 2. Log the event

  logger.info({
    userId,
    event,
    pointsDelta,
  }, 'Updating Orni Score (placeholder)');

  // Placeholder - actual implementation would interact with on-chain program
}

/**
 * Trigger liquidation for a defaulted factoring
 */
export async function triggerLiquidation(factoringId: string): Promise<{
  success: boolean;
  method: 'collateral' | 'protocol_loss';
  amountRecovered?: number;
}> {
  const factoring = await factoringService.getFactoringById(factoringId);

  if (factoring.status !== 'disbursed') {
    throw new Error(`Cannot liquidate factoring in status: ${factoring.status}`);
  }

  // Check if user has Safety Net collateral
  const userCollateral = await getSafetyNetBalance(factoring.user_id);
  const amountDue = factoring.remaining_balance || (factoring.advance_amount + factoring.fee_amount);

  if (userCollateral >= amountDue) {
    // Liquidate collateral
    logger.info({
      factoringId,
      userId: factoring.user_id,
      amountDue,
      collateralAvailable: userCollateral,
    }, 'Liquidating collateral for defaulted factoring');

    // In a real implementation, call orni-lending liquidate instruction
    await factoringService.markDefaulted(factoringId);

    // Apply severe score penalty
    await updateOrniScore(factoring.user_id, 'FACTORING_DEFAULTED_LIQUIDATION', -100);

    return {
      success: true,
      method: 'collateral',
      amountRecovered: amountDue,
    };
  }

  // Protocol absorbs loss
  logger.warn({
    factoringId,
    userId: factoring.user_id,
    amountDue,
    collateralAvailable: userCollateral,
  }, 'Protocol absorbing loss for defaulted factoring');

  await absorbProtocolLoss(factoring);
  await factoringService.markDefaulted(factoringId);
  await flagUserAccount(factoring.user_id, 'factoring_default');

  // Apply severe score penalty
  await updateOrniScore(factoring.user_id, 'FACTORING_DEFAULTED_PROTOCOL_LOSS', -100);

  return {
    success: true,
    method: 'protocol_loss',
    amountRecovered: userCollateral,
  };
}

/**
 * Get user's Safety Net collateral balance
 */
async function getSafetyNetBalance(userId: string): Promise<number> {
  // In a real implementation, this would query the on-chain Safety Net vault
  // Placeholder returns 0 (no collateral)

  logger.debug({ userId }, 'Checking Safety Net balance (placeholder)');
  return 0;
}

/**
 * Record protocol loss for uncollectable debt
 */
async function absorbProtocolLoss(factoring: InvoiceFactoring): Promise<void> {
  const lossAmount = factoring.remaining_balance ||
    (factoring.advance_amount + factoring.fee_amount - (factoring.amount_repaid || 0));

  logger.warn({
    factoringId: factoring.id,
    userId: factoring.user_id,
    lossAmount,
  }, 'Protocol absorbing loss');

  // In a real implementation, this would:
  // 1. Record the loss in a protocol losses table
  // 2. Update protocol reserve calculations
  // 3. Trigger alerts if loss threshold exceeded
}

/**
 * Flag user account for default
 */
async function flagUserAccount(userId: string, reason: string): Promise<void> {
  logger.warn({
    userId,
    reason,
  }, 'Flagging user account');

  // In a real implementation, this would:
  // 1. Add user to blocked list for factoring
  // 2. Update user's account status
  // 3. Send notification about default
}

/**
 * Process invoice payment and route to appropriate destination
 * Called by the payment flow when an invoice payment is received
 */
export async function processInvoicePayment(
  invoiceId: string,
  paymentSignature: string,
  paymentAmount: number
): Promise<{
  success: boolean;
  routedTo: 'creator' | 'vault';
  settlementResult?: SettlementResult;
}> {
  const invoice = await invoiceService.getInvoiceById(invoiceId);

  // Record payment on invoice
  await invoiceService.recordPayment(invoiceId, paymentSignature);

  if (invoice.is_factored) {
    // Route through settlement
    const settlementResult = await settleFactoring(invoiceId, paymentSignature, paymentAmount);

    return {
      success: true,
      routedTo: 'vault',
      settlementResult,
    };
  }

  // Non-factored invoice - payment goes directly to creator
  return {
    success: true,
    routedTo: 'creator',
  };
}

export default {
  settleFactoring,
  triggerLiquidation,
  processInvoicePayment,
};
