const { prorate, validateInput } = require('./proration');
const fs = require('fs');
const path = require('path');

/**
 * Test Suite for Allocation Proration Algorithm
 * 
 * Tests against provided datasets and edge cases
 */

// ANSI color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

class TestRunner {
  constructor() {
    this.passed = 0;
    this.failed = 0;
    this.tests = [];
  }

  test(name, fn) {
    this.tests.push({ name, fn });
  }

  async run() {
    console.log('\n' + '='.repeat(70));
    console.log(`${colors.cyan}🧪 ALLOCATION PRORATION TEST SUITE${colors.reset}`);
    console.log('='.repeat(70) + '\n');

    for (const { name, fn } of this.tests) {
      try {
        await fn();
        this.passed++;
        console.log(`${colors.green}✓${colors.reset} ${name}`);
      } catch (error) {
        this.failed++;
        console.log(`${colors.red}✗${colors.reset} ${name}`);
        console.log(`  ${colors.red}Error: ${error.message}${colors.reset}`);
      }
    }

    console.log('\n' + '='.repeat(70));
    console.log(`${colors.cyan}TEST RESULTS${colors.reset}`);
    console.log('='.repeat(70));
    console.log(`${colors.green}Passed: ${this.passed}${colors.reset}`);
    console.log(`${colors.red}Failed: ${this.failed}${colors.reset}`);
    console.log(`Total: ${this.passed + this.failed}`);
    console.log('='.repeat(70) + '\n');

    return this.failed === 0;
  }
}

function assertEqual(actual, expected, message = '') {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `${message}\n  Expected: ${JSON.stringify(expected)}\n  Actual: ${JSON.stringify(actual)}`
    );
  }
}

function assertClose(actual, expected, tolerance = 0.00001, message = '') {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(
      `${message}\n  Expected: ${expected}\n  Actual: ${actual}\n  Difference: ${Math.abs(actual - expected)}`
    );
  }
}

function assertObjectClose(actual, expected, tolerance = 0.00001) {
  const actualKeys = Object.keys(actual).sort();
  const expectedKeys = Object.keys(expected).sort();
  
  assertEqual(actualKeys, expectedKeys, 'Keys mismatch');
  
  for (const key of actualKeys) {
    assertClose(
      actual[key], 
      expected[key], 
      tolerance, 
      `Value mismatch for key "${key}"`
    );
  }
}

// Load test data from files
function loadTestData(filename) {
  const dataPath = path.join(__dirname, '../../../data', filename);
  const content = fs.readFileSync(dataPath, 'utf8');
  return JSON.parse(content);
}

// Create test runner
const runner = new TestRunner();

// Test 1: Simple case 1 - Basic proration
runner.test('Simple Case 1: Basic proration with limited allocation', () => {
  const input = loadTestData('simple_1_input.json');
  const expected = loadTestData('simple_1_output.json');
  const result = prorate(input);
  
  assertObjectClose(result, expected);
});

// Test 2: Simple case 2 - Sufficient allocation
runner.test('Simple Case 2: Sufficient allocation for all requests', () => {
  const input = loadTestData('simple_2_input.json');
  const expected = loadTestData('simple_2_output.json');
  const result = prorate(input);
  
  assertObjectClose(result, expected);
});

// Test 3: Complex case 1 - Mixed request/average ratios
runner.test('Complex Case 1: Mixed request/average ratios with caps', () => {
  const input = loadTestData('complex_1_input.json');
  const expected = loadTestData('complex_1_output.json');
  const result = prorate(input);
  
  assertObjectClose(result, expected);
});

// Test 4: Complex case 2 - Similar to complex 1 with different requests
runner.test('Complex Case 2: Edge case with small requests', () => {
  const input = loadTestData('complex_2_input.json');
  const expected = loadTestData('complex_2_output.json');
  const result = prorate(input);
  
  assertObjectClose(result, expected);
});

// Test 5: Edge case - Zero allocation
runner.test('Edge Case: Zero allocation', () => {
  const input = {
    allocation_amount: 0,
    investor_amounts: [
      { name: 'Investor A', requested_amount: 100, average_amount: 50 },
      { name: 'Investor B', requested_amount: 50, average_amount: 25 }
    ]
  };
  const result = prorate(input);
  assertEqual(result, { 'Investor A': 0, 'Investor B': 0 });
});

// Test 6: Edge case - Single investor
runner.test('Edge Case: Single investor', () => {
  const input = {
    allocation_amount: 50,
    investor_amounts: [
      { name: 'Investor A', requested_amount: 100, average_amount: 50 }
    ]
  };
  const result = prorate(input);
  assertEqual(result, { 'Investor A': 50 });
});

// Test 7: Edge case - All investors have zero average
runner.test('Edge Case: All investors have zero average', () => {
  const input = {
    allocation_amount: 100,
    investor_amounts: [
      { name: 'Investor A', requested_amount: 50, average_amount: 0 },
      { name: 'Investor B', requested_amount: 50, average_amount: 0 }
    ]
  };
  const result = prorate(input);
  // Should distribute equally when all have zero average
  assertEqual(result, { 'Investor A': 50, 'Investor B': 50 });
});

// Test 8: Validation - Invalid allocation amount
runner.test('Validation: Invalid allocation amount', () => {
  const input = {
    allocation_amount: -100,
    investor_amounts: [
      { name: 'Investor A', requested_amount: 100, average_amount: 50 }
    ]
  };
  const result = prorate(input);
  if (!result.error) {
    throw new Error('Expected validation error for negative allocation');
  }
});

// Test 9: Validation - Missing investor name
runner.test('Validation: Missing investor name', () => {
  const input = {
    allocation_amount: 100,
    investor_amounts: [
      { requested_amount: 100, average_amount: 50 }
    ]
  };
  const result = prorate(input);
  if (!result.error) {
    throw new Error('Expected validation error for missing name');
  }
});

// Test 10: Validation - Empty investor array
runner.test('Validation: Empty investor array', () => {
  const input = {
    allocation_amount: 100,
    investor_amounts: []
  };
  const result = prorate(input);
  if (!result.error) {
    throw new Error('Expected validation error for empty investor array');
  }
});

// Test 11: Business rule - No investor exceeds request
runner.test('Business Rule: No investor exceeds their requested amount', () => {
  const input = loadTestData('complex_1_input.json');
  const result = prorate(input);
  
  input.investor_amounts.forEach(investor => {
    if (result[investor.name] > investor.requested_amount + 0.00001) {
      throw new Error(
        `${investor.name} exceeds request: ${result[investor.name]} > ${investor.requested_amount}`
      );
    }
  });
});

// Test 12: Business rule - All allocation used when possible
runner.test('Business Rule: All allocation used when investors want it', () => {
  const input = loadTestData('simple_1_input.json');
  const result = prorate(input);
  
  const totalAllocated = Object.values(result).reduce((sum, val) => sum + val, 0);
  assertClose(
    totalAllocated, 
    input.allocation_amount, 
    0.00001,
    'Total allocated should match allocation amount'
  );
});

// Test 13: Performance test with many investors
runner.test('Performance: Handle 100 investors efficiently', () => {
  const investors = [];
  for (let i = 0; i < 100; i++) {
    investors.push({
      name: `Investor ${i}`,
      requested_amount: Math.random() * 1000 + 100,
      average_amount: Math.random() * 500 + 50
    });
  }
  
  const input = {
    allocation_amount: 10000,
    investor_amounts: investors
  };
  
  const start = Date.now();
  const result = prorate(input);
  const duration = Date.now() - start;
  
  if (duration > 1000) {
    throw new Error(`Performance issue: took ${duration}ms (should be < 1000ms)`);
  }
  
  // Verify no errors
  if (result.error) {
    throw new Error(`Calculation failed: ${result.error}`);
  }
  
  console.log(`    (completed in ${duration}ms)`);
});

// Test 14: Precision test - Very small amounts
runner.test('Precision: Handle very small amounts correctly', () => {
  const input = {
    allocation_amount: 0.01,
    investor_amounts: [
      { name: 'Investor A', requested_amount: 0.008, average_amount: 0.005 },
      { name: 'Investor B', requested_amount: 0.005, average_amount: 0.003 }
    ]
  };
  const result = prorate(input);
  
  const totalAllocated = Object.values(result).reduce((sum, val) => sum + val, 0);
  assertClose(totalAllocated, input.allocation_amount, 0.00001);
});

// Test 15: Real-world scenario
runner.test('Real-world: Mixed investor profiles', () => {
  const input = {
    allocation_amount: 1000000,
    investor_amounts: [
      { name: 'Large Institutional', requested_amount: 800000, average_amount: 500000 },
      { name: 'Mid-size Fund', requested_amount: 300000, average_amount: 200000 },
      { name: 'Small Angel 1', requested_amount: 50000, average_amount: 25000 },
      { name: 'Small Angel 2', requested_amount: 50000, average_amount: 25000 },
      { name: 'First-time Investor', requested_amount: 10000, average_amount: 5000 }
    ]
  };
  
  const result = prorate(input);
  
  // Verify no errors
  if (result.error) {
    throw new Error(`Calculation failed: ${result.error}`);
  }
  
  // Verify constraints
  input.investor_amounts.forEach(investor => {
    if (result[investor.name] > investor.requested_amount + 0.00001) {
      throw new Error(`${investor.name} exceeds request`);
    }
  });
  
  const totalAllocated = Object.values(result).reduce((sum, val) => sum + val, 0);
  assertClose(totalAllocated, input.allocation_amount, 0.01);
});

// Run all tests
runner.run().then(success => {
  process.exit(success ? 0 : 1);
});
