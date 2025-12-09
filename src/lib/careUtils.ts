import { supabase } from "@/integrations/supabase/client";

/**
 * Records a CARE contribution when a payment is processed.
 * This function is designed to be called from the Stripe webhook
 * when a payment is confirmed.
 * 
 * @param corretorId - The user/corretor ID
 * @param amount - The contribution amount (10% of payment)
 * @param paymentReference - The Stripe event/invoice ID
 * @returns Promise with success status
 */
export async function recordCareContribution(
  corretorId: string,
  amount: number,
  paymentReference: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('imobizap_care_contributions')
      .insert({
        corretor_id: corretorId,
        amount,
        payment_reference: paymentReference
      });

    if (error) {
      console.error('Error recording CARE contribution:', error);
      return { success: false, error: error.message };
    }

    console.log(`✅ CARE contribution recorded: R$${amount.toFixed(2)} for corretor ${corretorId}`);
    return { success: true };
  } catch (err) {
    console.error('Unexpected error recording CARE contribution:', err);
    return { success: false, error: 'Unexpected error' };
  }
}

/**
 * Calculates the CARE contribution amount from a payment.
 * Currently 10% of all revenue goes to CARE.
 * 
 * @param paymentAmount - The total payment amount in cents
 * @returns The CARE contribution amount in reais (decimal)
 */
export function calculateCareAmount(paymentAmountCents: number): number {
  // Convert cents to reais and calculate 10%
  const amountReais = paymentAmountCents / 100;
  return amountReais * 0.10;
}

/**
 * Gets the total CARE contribution for a specific corretor.
 * 
 * @param corretorId - The corretor ID
 * @returns Promise with total contribution amount
 */
export async function getTotalCareContribution(
  corretorId: string
): Promise<{ total: number; count: number }> {
  try {
    const { data, error } = await supabase
      .from('imobizap_care_contributions')
      .select('amount')
      .eq('corretor_id', corretorId);

    if (error) {
      console.error('Error fetching CARE contributions:', error);
      return { total: 0, count: 0 };
    }

    const total = data?.reduce((sum, item) => sum + Number(item.amount), 0) || 0;
    return { total, count: data?.length || 0 };
  } catch (err) {
    console.error('Unexpected error fetching CARE contributions:', err);
    return { total: 0, count: 0 };
  }
}
