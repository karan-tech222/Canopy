/**
 * Allocation Proration Algorithm
 * 
 * This algorithm distributes limited allocation among investors based on their
 * historical average investment amounts while respecting requested amounts.
 * 
 * Key Principles:
 * 1. No investor receives more than they requested
 * 2. All available allocation is used if investors want it
 * 3. Distribution is proportional to average investment amounts
 * 
 * Algorithm Strategy:
 * - Uses iterative proration to handle edge cases where some investors hit their caps
 * - Redistributes excess allocation from capped investors to remaining investors
 * - Maintains precision with floating-point arithmetic
 */

class Logger {
  constructor(enabled = process.env.NODE_ENV !== 'production') {
    this.enabled = enabled;
  }

  info(message, data = null) {
    if (this.enabled) {
      console.log(`[INFO] ${message}`, data ? JSON.stringify(data, null, 2) : '');
    }
  }

  debug(message, data = null) {
    if (this.enabled) {
      console.log(`[DEBUG] ${message}`, data ? JSON.stringify(data, null, 2) : '');
    }
  }

  error(message, error = null) {
    console.error(`[ERROR] ${message}`, error || '');
  }

  warn(message, data = null) {
    if (this.enabled) {
      console.warn(`[WARN] ${message}`, data || '');
    }
  }
}

const logger = new Logger();

/**
 * @param {Object} input - The input object containing allocation and investor data
 * @returns {Object} - Validation result with isValid flag and error message
 */
function validateInput(input) {
  logger.debug('Validating input data');

  if (!input || typeof input !== 'object') {
    return { isValid: false, error: 'Input must be an object' };
  }

  if (typeof input.allocation_amount !== 'number' || input.allocation_amount < 0) {
    return { isValid: false, error: 'allocation_amount must be a non-negative number' };
  }

  if (!Array.isArray(input.investor_amounts)) {
    return { isValid: false, error: 'investor_amounts must be an array' };
  }

  if (input.investor_amounts.length === 0) {
    return { isValid: false, error: 'investor_amounts cannot be empty' };
  }

  // Validate each investor
  for (let i = 0; i < input.investor_amounts.length; i++) {
    const investor = input.investor_amounts[i];
    
    if (!investor.name || typeof investor.name !== 'string') {
      return { isValid: false, error: `Investor at index ${i} must have a valid name` };
    }

    if (typeof investor.requested_amount !== 'number' || investor.requested_amount < 0) {
      return { isValid: false, error: `${investor.name}: requested_amount must be a non-negative number` };
    }

    if (typeof investor.average_amount !== 'number' || investor.average_amount < 0) {
      return { isValid: false, error: `${investor.name}: average_amount must be a non-negative number` };
    }
  }

  logger.info('Input validation passed');
  return { isValid: true };
}

/** 
 * This is handles complex cases where:
 * - Some investors request less than their average (get full request)
 * - Some investors hit their request cap during proration (excess redistributed)
 * - Precision needs to be maintained throughout calculations
 * 
 * @param {number} allocationAmount - Total available allocation to distribute
 * @param {Array} investors - Array of investor objects with name, requested_amount, average_amount
 * @returns {Object} - Map of investor names to their final allocated amounts
 */
function calculateProration(allocationAmount, investors) {
  logger.info('Starting proration calculation', {
    allocation: allocationAmount,
    investorCount: investors.length
  });

  // Handle edge case: no allocation or no investors
  if (allocationAmount === 0 || investors.length === 0) {
    const result = {};
    investors.forEach(inv => result[inv.name] = 0);
    logger.info('Zero allocation scenario', result);
    return result;
  }

  // Calculate total requested
  const totalRequested = investors.reduce((sum, inv) => sum + inv.requested_amount, 0);
  
  // Case 1: Enough allocation for everyone to get what they requested
  if (allocationAmount >= totalRequested) {
    const result = {};
    investors.forEach(inv => result[inv.name] = inv.requested_amount);
    logger.info('Sufficient allocation - everyone gets full request', result);
    return result;
  }

  // Case 2: Limited allocation - need to prorate
  logger.debug('Limited allocation scenario - beginning iterative proration');
  
  // Initialize tracking structures
  const result = {};
  const active = new Set(investors.map(inv => inv.name));
  let remainingAllocation = allocationAmount;
  
  // Initialize all investors to 0
  investors.forEach(inv => result[inv.name] = 0);
  
  let iteration = 0;
  const maxIterations = investors.length + 1;
  
  // Iteratively distribute allocation
  while (active.size > 0 && remainingAllocation > 0.000001 && iteration < maxIterations) {
    iteration++;
    logger.debug(`Iteration ${iteration}`, {
      activeInvestors: active.size,
      remainingAllocation: remainingAllocation.toFixed(6)
    });
    
    // Get active investors (not yet at their cap)
    const activeInvestors = investors.filter(inv => active.has(inv.name));
    
    // Calculate total average for active investors
    const totalAverage = activeInvestors.reduce((sum, inv) => sum + inv.average_amount, 0);
    
    if (totalAverage === 0) {
      // Edge case: all active investors have 0 average
      // Distribute equally among those with remaining capacity
      const equalShare = remainingAllocation / activeInvestors.length;
      activeInvestors.forEach(inv => {
        const canReceive = Math.min(equalShare, inv.requested_amount - result[inv.name]);
        result[inv.name] += canReceive;
        remainingAllocation -= canReceive;
      });
      break;
    }
    
    // Calculate prorated amounts for this iteration
    const capped = [];
    let allocationUsedThisRound = 0;
    
    activeInvestors.forEach(inv => {
      // Calculate proportional share based on average
      const proratedAmount = (inv.average_amount / totalAverage) * remainingAllocation;
      const currentTotal = result[inv.name];
      const maxCanReceive = inv.requested_amount - currentTotal;
      
      if (proratedAmount >= maxCanReceive - 0.000001) {
        // This investor hits their cap in this round
        result[inv.name] = inv.requested_amount;
        allocationUsedThisRound += maxCanReceive;
        capped.push(inv.name);
        active.delete(inv.name);
        
        logger.debug(`${inv.name} capped at ${inv.requested_amount}`);
      } else {
        // This investor receives their prorated share
        result[inv.name] += proratedAmount;
        allocationUsedThisRound += proratedAmount;
      }
    });
    
    remainingAllocation -= allocationUsedThisRound;
    
    // If no one was capped and we still have active investors,
    // we've distributed everything proportionally
    if (capped.length === 0) {
      break;
    }
  }
  
  // Handle any remaining dust due to floating-point precision
  // Give it to the investor with the largest request who isn't at cap
  if (remainingAllocation > 0.000001) {
    logger.warn(`Remaining dust allocation: ${remainingAllocation}`);
    const notAtCap = investors.filter(inv => 
      result[inv.name] < inv.requested_amount - 0.000001
    ).sort((a, b) => b.requested_amount - a.requested_amount);
    
    if (notAtCap.length > 0) {
      const recipient = notAtCap[0].name;
      const canReceive = Math.min(remainingAllocation, notAtCap[0].requested_amount - result[recipient]);
      result[recipient] += canReceive;
      logger.debug(`Allocated dust to ${recipient}: ${canReceive}`);
    }
  }

  // Round results to reasonable precision (avoid floating point artifacts)
  Object.keys(result).forEach(name => {
    result[name] = Math.round(result[name] * 100000) / 100000;
  });

  logger.info('Proration calculation complete', result);
  
  // Verification
  const totalAllocated = Object.values(result).reduce((sum, val) => sum + val, 0);
  logger.info('Verification', {
    totalAllocated: totalAllocated.toFixed(6),
    targetAllocation: allocationAmount.toFixed(6),
    difference: Math.abs(totalAllocated - allocationAmount).toFixed(6)
  });

  return result;
}

/**
 * Main entry point for proration calculation
 * @param {Object} input - Input object with allocation_amount and investor_amounts
 * @returns {Object} - Result object with allocated amounts or error
 */
function prorate(input) {
  logger.info('=== Starting Proration Process ===');
  
  const validation = validateInput(input);
  if (!validation.isValid) {
    logger.error('Validation failed', validation.error);
    return { error: validation.error };
  }

  try {
    const result = calculateProration(
      input.allocation_amount,
      input.investor_amounts
    );
    
    logger.info('=== Proration Process Complete ===');
    return result;
  } catch (error) {
    logger.error('Proration calculation failed', error);
    return { error: 'Internal calculation error: ' + error.message };
  }
}

module.exports = {
  prorate,
  calculateProration,
  validateInput,
  Logger
};
