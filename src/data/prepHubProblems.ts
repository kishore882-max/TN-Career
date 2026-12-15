export type PrepDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface PrepExample {
  input: string;
  output: string;
}

export interface PrepTestCase {
  input: unknown[];
  expected: unknown;
}

export interface PrepProblem {
  id: string;
  title: string;
  topic: string;
  difficulty: PrepDifficulty;
  statement: string;
  examples: PrepExample[];
  constraints: string[];
  hints: string[];
  starterCode: string;
  testCases: PrepTestCase[];
}

export const TOPICS: string[] = [
  'Conditionals',
  'Arrays',
  'Strings',
  'Hashing',
  'Two Pointers',
  'Stack and Queue',
  'Recursion',
  'Trees',
  'Graphs',
  'Sorting',
  'Binary Search',
  'Dynamic Programming',
];

export const POINTS_BY_DIFFICULTY: Record<PrepDifficulty, number> = {
  Easy: 25,
  Medium: 20,
  Hard: 15,
};

// Add more problems to this array without changing any other code.
// First 2 testCases are visible; the remaining 3 are hidden.
export const PROBLEMS: PrepProblem[] = [
  // -------------------- CONDITIONALS --------------------
  {
    id: 'cond-1',
    title: 'Classify Number Sign',
    topic: 'Conditionals',
    difficulty: 'Easy',
    statement:
      'Given an integer n, return "Positive" if n > 0, "Negative" if n < 0, or "Zero" if n === 0.',
    examples: [
      { input: 'n = 7', output: '"Positive"' },
      { input: 'n = -3', output: '"Negative"' },
    ],
    constraints: ['-10^9 <= n <= 10^9'],
    hints: [
      'Check n > 0 first, then n < 0.',
      'If neither condition is true, the number must be 0.',
    ],
    starterCode:
      'function classifyNumber(n) {\n  // Return "Positive", "Negative", or "Zero"\n  \n}',
    testCases: [
      { input: [7], expected: 'Positive' },
      { input: [-3], expected: 'Negative' },
      { input: [0], expected: 'Zero' },
      { input: [1000000], expected: 'Positive' },
      { input: [-999], expected: 'Negative' },
    ],
  },
  {
    id: 'cond-2',
    title: 'Leap Year Checker',
    topic: 'Conditionals',
    difficulty: 'Medium',
    statement:
      'Given a year (positive integer), return true if it is a leap year and false otherwise.\nA year is a leap year if it is divisible by 400, OR divisible by 4 and NOT divisible by 100.',
    examples: [
      { input: 'year = 2024', output: 'true' },
      { input: 'year = 1900', output: 'false' },
    ],
    constraints: ['1 <= year <= 9999'],
    hints: [
      'Check divisibility by 400 first or combine conditions using || and &&.',
      'Century years like 1900 and 2100 are not leap years, but 2000 is.',
    ],
    starterCode: 'function isLeapYear(year) {\n  // Return true or false\n  \n}',
    testCases: [
      { input: [2024], expected: true },
      { input: [1900], expected: false },
      { input: [2000], expected: true },
      { input: [2023], expected: false },
      { input: [2400], expected: true },
    ],
  },
  {
    id: 'cond-3',
    title: 'Triangle Classifier',
    topic: 'Conditionals',
    difficulty: 'Hard',
    statement:
      'Given three integers a, b, and c representing side lengths, return:\n- "Invalid" if any side <= 0 or the triangle inequality fails (sum of any two sides <= third side).\n- "Equilateral" if all three sides are equal.\n- "Isosceles" if exactly two sides are equal.\n- "Scalene" if all three sides are different.',
    examples: [
      { input: 'a = 3, b = 3, c = 3', output: '"Equilateral"' },
      { input: 'a = 1, b = 2, c = 3', output: '"Invalid"' },
    ],
    constraints: ['-10^5 <= a, b, c <= 10^5'],
    hints: [
      'Validate positive lengths and all three inequalities: a+b>c, a+c>b, b+c>a.',
      "Check Equilateral before Isosceles so three equal sides aren't mislabeled.",
    ],
    starterCode:
      'function classifyTriangle(a, b, c) {\n  // Return "Invalid", "Equilateral", "Isosceles", or "Scalene"\n  \n}',
    testCases: [
      { input: [3, 3, 3], expected: 'Equilateral' },
      { input: [1, 2, 3], expected: 'Invalid' },
      { input: [5, 5, 8], expected: 'Isosceles' },
      { input: [3, 4, 5], expected: 'Scalene' },
      { input: [-2, 4, 5], expected: 'Invalid' },
    ],
  },

  // -------------------- ARRAYS --------------------
  {
    id: 'arr-1',
    title: 'Maximum Element in Array',
    topic: 'Arrays',
    difficulty: 'Easy',
    statement:
      'Given a non-empty array of integers nums, return the largest integer in the array.',
    examples: [
      { input: 'nums = [3, 9, 2, 5]', output: '9' },
      { input: 'nums = [-10, -3, -7]', output: '-3' },
    ],
    constraints: ['1 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9'],
    hints: [
      'Initialize best = nums[0], NOT 0, so negative arrays work properly.',
      'Loop from index 1 to the end and update best whenever nums[i] > best.',
    ],
    starterCode: 'function maxElement(nums) {\n  // Return the maximum integer in nums\n  \n}',
    testCases: [
      { input: [[3, 9, 2, 5]], expected: 9 },
      { input: [[-10, -3, -7]], expected: -3 },
      { input: [[42]], expected: 42 },
      { input: [[0, 0, 0]], expected: 0 },
      { input: [[12, 99, 100, 4, -50]], expected: 100 },
    ],
  },
  {
    id: 'arr-2',
    title: 'Product of Array Except Self',
    topic: 'Arrays',
    difficulty: 'Medium',
    statement:
      'Given an integer array nums, return an array answer such that answer[i] is equal to the product of all the elements of nums except nums[i]. Solve it without using division.',
    examples: [
      { input: 'nums = [1, 2, 3, 4]', output: '[24, 12, 8, 6]' },
      { input: 'nums = [-1, 1, 0, -3, 3]', output: '[0, 0, 9, 0, 0]' },
    ],
    constraints: ['2 <= nums.length <= 10^4', 'Product fits in safe JS integer'],
    hints: [
      'Build prefix products from left to right into the result array.',
      'Then sweep right to left multiplying by a running suffix product (convert -0 to 0 if needed).',
    ],
    starterCode:
      'function productExceptSelf(nums) {\n  // Return array of products except self\n  \n}',
    testCases: [
      { input: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { input: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
      { input: [[2, 3]], expected: [3, 2] },
      { input: [[0, 0, 5]], expected: [0, 0, 0] },
      { input: [[5, -2, 4]], expected: [-8, 20, -10] },
    ],
  },
  {
    id: 'arr-3',
    title: 'First Missing Positive',
    topic: 'Arrays',
    difficulty: 'Hard',
    statement:
      'Given an unsorted integer array nums, return the smallest positive integer (>= 1) that does not appear in nums.',
    examples: [
      { input: 'nums = [3, 4, -1, 1]', output: '2' },
      { input: 'nums = [1, 2, 0]', output: '3' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^6 <= nums[i] <= 10^6'],
    hints: [
      'The answer must lie in the range [1, nums.length + 1].',
      'Place each valid value x (1 <= x <= n) at index x - 1 using cyclic swaps, or check membership in a Set.',
    ],
    starterCode:
      'function firstMissingPositive(nums) {\n  // Return the smallest missing positive integer\n  \n}',
    testCases: [
      { input: [[3, 4, -1, 1]], expected: 2 },
      { input: [[1, 2, 0]], expected: 3 },
      { input: [[7, 8, 9, 11]], expected: 1 },
      { input: [[1, 2, 3, 4, 5]], expected: 6 },
      { input: [[2, 1]], expected: 3 },
    ],
  },

  // -------------------- STRINGS --------------------
  {
    id: 'str-1',
    title: 'Reverse String',
    topic: 'Strings',
    difficulty: 'Easy',
    statement: 'Given a string s, return the string reversed.',
    examples: [
      { input: 's = "hello"', output: '"olleh"' },
      { input: 's = "PrepHub"', output: '"buHperP"' },
    ],
    constraints: ['0 <= s.length <= 10^5'],
    hints: ['Iterate backwards from s.length - 1 down to 0, or split, reverse, and join.'],
    starterCode: 'function reverseString(s) {\n  // Return reversed string\n  \n}',
    testCases: [
      { input: ['hello'], expected: 'olleh' },
      { input: ['PrepHub'], expected: 'buHperP' },
      { input: [''], expected: '' },
      { input: ['a'], expected: 'a' },
      { input: ['12345'], expected: '54321' },
    ],
  },
  {
    id: 'str-2',
    title: 'Longest Substring Without Repeating Characters',
    topic: 'Strings',
    difficulty: 'Medium',
    statement:
      'Given a string s, return the length of the longest substring that contains no repeating characters.',
    examples: [
      { input: 's = "abcabcbb"', output: '3' },
      { input: 's = "bbbbb"', output: '1' },
    ],
    constraints: ['0 <= s.length <= 5 * 10^4'],
    hints: [
      "Use a sliding window [left, right] with a Map storing each character's last seen index.",
      'When you see a duplicate inside the window, move left to Math.max(left, lastSeen + 1).',
    ],
    starterCode:
      'function lengthOfLongestSubstring(s) {\n  // Return maximum length of substring without repeats\n  \n}',
    testCases: [
      { input: ['abcabcbb'], expected: 3 },
      { input: ['bbbbb'], expected: 1 },
      { input: ['pwwkew'], expected: 3 },
      { input: [''], expected: 0 },
      { input: ['abcdef'], expected: 6 },
    ],
  },
  {
    id: 'str-3',
    title: 'Minimum Window Substring',
    topic: 'Strings',
    difficulty: 'Hard',
    statement:
      'Given two strings s and t, return the shortest substring of s that contains every character of t (including duplicates). If no such substring exists, return "".',
    examples: [
      { input: 's = "ADOBECODEBANC", t = "ABC"', output: '"BANC"' },
      { input: 's = "a", t = "aa"', output: '""' },
    ],
    constraints: [
      '1 <= s.length, t.length <= 10^4',
      'Unique shortest window guaranteed when one exists',
    ],
    hints: [
      'Count required character frequencies from t.',
      'Expand the right pointer until all characters are satisfied, then shrink from the left while staying valid.',
    ],
    starterCode: 'function minWindow(s, t) {\n  // Return minimum window substring or ""\n  \n}',
    testCases: [
      { input: ['ADOBECODEBANC', 'ABC'], expected: 'BANC' },
      { input: ['a', 'aa'], expected: '' },
      { input: ['a', 'a'], expected: 'a' },
      { input: ['aaflslflsldkalskaaa', 'aaa'], expected: 'aaa' },
      { input: ['XYZABBC', 'ABC'], expected: 'ABBC' },
    ],
  },

  // -------------------- HASHING --------------------
  {
    id: 'hash-1',
    title: 'Two Sum',
    topic: 'Hashing',
    difficulty: 'Easy',
    statement:
      'Given an array of integers nums and an integer target, return the 0-based indices [i, j] (i < j) of the two numbers that add up to target. Exactly one valid pair exists.',
    examples: [
      { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]' },
      { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]' },
    ],
    constraints: ['2 <= nums.length <= 10^4'],
    hints: [
      'Use a Map to remember each value and its index as you iterate.',
      'For nums[i], check if target - nums[i] is already in the Map.',
    ],
    starterCode: 'function twoSum(nums, target) {\n  // Return [i, j]\n  \n}',
    testCases: [
      { input: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { input: [[3, 2, 4], 6], expected: [1, 2] },
      { input: [[3, 3], 6], expected: [0, 1] },
      { input: [[-1, -2, -3, -4, -5], -8], expected: [2, 4] },
      { input: [[10, 20, 30, 40], 70], expected: [2, 3] },
    ],
  },
  {
    id: 'hash-2',
    title: 'Valid Anagram',
    topic: 'Hashing',
    difficulty: 'Medium',
    statement:
      'Given two strings s and t, return true if t is an anagram of s (same character frequencies), and false otherwise.',
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: 'true' },
      { input: 's = "rat", t = "car"', output: 'false' },
    ],
    constraints: ['0 <= s.length, t.length <= 5 * 10^4'],
    hints: [
      'If s.length !== t.length, immediately return false.',
      'Count characters of s in an object/Map, then decrement while looping over t.',
    ],
    starterCode: 'function isAnagram(s, t) {\n  // Return true or false\n  \n}',
    testCases: [
      { input: ['anagram', 'nagaram'], expected: true },
      { input: ['rat', 'car'], expected: false },
      { input: ['listen', 'silent'], expected: true },
      { input: ['aacc', 'ccac'], expected: false },
      { input: ['', ''], expected: true },
    ],
  },
  {
    id: 'hash-3',
    title: 'Subarray Sum Equals K',
    topic: 'Hashing',
    difficulty: 'Hard',
    statement:
      'Given an array of integers nums and an integer k, return the total number of contiguous subarrays whose sum equals k.',
    examples: [
      { input: 'nums = [1, 1, 1], k = 2', output: '2' },
      { input: 'nums = [1, 2, 3], k = 3', output: '2' },
    ],
    constraints: ['1 <= nums.length <= 2 * 10^4', '-1000 <= nums[i] <= 1000'],
    hints: [
      'Maintain a running prefixSum and a Map of prefixSum -> frequency (initialized with {0: 1}).',
      'Each time prefixSum - k exists in the Map, add its frequency to the answer.',
    ],
    starterCode:
      'function subarraySum(nums, k) {\n  // Return count of subarrays summing to k\n  \n}',
    testCases: [
      { input: [[1, 1, 1], 2], expected: 2 },
      { input: [[1, 2, 3], 3], expected: 2 },
      { input: [[1, -1, 0], 0], expected: 3 },
      { input: [[3, 4, 7, 2, -3, 1, 4, 2], 7], expected: 4 },
      { input: [[5], 5], expected: 1 },
    ],
  },

  // -------------------- TWO POINTERS --------------------
  {
    id: 'tp-1',
    title: 'Valid Palindrome',
    topic: 'Two Pointers',
    difficulty: 'Easy',
    statement:
      'Given a string s, return true if it is a palindrome after converting uppercase letters to lowercase and removing all non-alphanumeric characters.',
    examples: [
      { input: 's = "A man, a plan, a canal: Panama"', output: 'true' },
      { input: 's = "race a car"', output: 'false' },
    ],
    constraints: ['0 <= s.length <= 10^5'],
    hints: [
      "Strip non-alphanumeric chars with s.toLowerCase().replace(/[^a-z0-9]/g, '').",
      'Compare characters using left and right pointers moving inward.',
    ],
    starterCode: 'function isPalindrome(s) {\n  // Return true or false\n  \n}',
    testCases: [
      { input: ['A man, a plan, a canal: Panama'], expected: true },
      { input: ['race a car'], expected: false },
      { input: [' '], expected: true },
      { input: ['0P'], expected: false },
      { input: ["Madam, in Eden, I'm Adam"], expected: true },
    ],
  },
  {
    id: 'tp-2',
    title: 'Container With Most Water',
    topic: 'Two Pointers',
    difficulty: 'Medium',
    statement:
      'Given an array height of non-negative integers where each element represents a vertical line at index i, find two lines that together with the x-axis hold the most water. Return the maximum area.',
    examples: [
      { input: 'height = [1, 8, 6, 2, 5, 4, 8, 3, 7]', output: '49' },
      { input: 'height = [1, 1]', output: '1' },
    ],
    constraints: ['2 <= height.length <= 10^5'],
    hints: [
      'Start pointers at left = 0 and right = height.length - 1.',
      'Area = Math.min(height[left], height[right]) * (right - left). Always move the shorter pointer inward.',
    ],
    starterCode: 'function maxArea(height) {\n  // Return maximum water area\n  \n}',
    testCases: [
      { input: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expected: 49 },
      { input: [[1, 1]], expected: 1 },
      { input: [[4, 3, 2, 1, 4]], expected: 16 },
      { input: [[1, 2, 1]], expected: 2 },
      { input: [[2, 3, 10, 5, 7, 8, 9]], expected: 36 },
    ],
  },
  {
    id: 'tp-3',
    title: 'Trapping Rain Water',
    topic: 'Two Pointers',
    difficulty: 'Hard',
    statement:
      'Given n non-negative integers representing an elevation map where the width of each bar is 1, compute how much rain water can be trapped after raining.',
    examples: [
      { input: 'height = [0,1,0,2,1,0,1,3,2,1,2,1]', output: '6' },
      { input: 'height = [4,2,0,3,2,5]', output: '9' },
    ],
    constraints: ['0 <= height.length <= 2 * 10^4'],
    hints: [
      'Water above index i depends on min(maxLeft, maxRight) - height[i].',
      'Track left, right, leftMax, and rightMax in O(n) time and O(1) space.',
    ],
    starterCode:
      'function trapWater(height) {\n  // Return total units of trapped rain water\n  \n}',
    testCases: [
      { input: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 },
      { input: [[4, 2, 0, 3, 2, 5]], expected: 9 },
      { input: [[1, 2, 3, 4]], expected: 0 },
      { input: [[]], expected: 0 },
      { input: [[3, 0, 2, 0, 4]], expected: 7 },
    ],
  },

  // -------------------- STACK AND QUEUE --------------------
  {
    id: 'sq-1',
    title: 'Valid Parentheses',
    topic: 'Stack and Queue',
    difficulty: 'Easy',
    statement:
      "Given a string s containing only '(', ')', '{', '}', '[' and ']', determine if the input string is valid (every open bracket is closed by the same type in the correct order).",
    examples: [
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' },
    ],
    constraints: ['0 <= s.length <= 10^4'],
    hints: [
      'Push opening brackets onto a stack.',
      'When encountering a closing bracket, pop from the stack and verify it matches.',
    ],
    starterCode: 'function isValidBrackets(s) {\n  // Return true or false\n  \n}',
    testCases: [
      { input: ['()[]{}'], expected: true },
      { input: ['(]'], expected: false },
      { input: ['({[]})'], expected: true },
      { input: ['([)]'], expected: false },
      { input: ['('], expected: false },
    ],
  },
  {
    id: 'sq-2',
    title: 'Daily Temperatures',
    topic: 'Stack and Queue',
    difficulty: 'Medium',
    statement:
      'Given an array of daily temperatures, return an array answer such that answer[i] is the number of days you have to wait after day i to get a warmer temperature. If there is no future warmer day, put 0.',
    examples: [
      { input: 'temps = [73,74,75,71,69,72,76,73]', output: '[1,1,4,2,1,1,0,0]' },
      { input: 'temps = [30,40,50,60]', output: '[1,1,1,0]' },
    ],
    constraints: ['1 <= temps.length <= 10^4'],
    hints: [
      'Use a monotonic decreasing stack storing indices of unresolved days.',
      'While current temp > temps[stack.top], pop index j and set answer[j] = i - j.',
    ],
    starterCode: 'function dailyTemperatures(temps) {\n  // Return wait-days array\n  \n}',
    testCases: [
      { input: [[73, 74, 75, 71, 69, 72, 76, 73]], expected: [1, 1, 4, 2, 1, 1, 0, 0] },
      { input: [[30, 40, 50, 60]], expected: [1, 1, 1, 0] },
      { input: [[60, 50, 40]], expected: [0, 0, 0] },
      { input: [[70]], expected: [0] },
      { input: [[55, 55, 60]], expected: [2, 1, 0] },
    ],
  },
  {
    id: 'sq-3',
    title: 'Sliding Window Maximum',
    topic: 'Stack and Queue',
    difficulty: 'Hard',
    statement:
      'Given an array nums and a sliding window size k, return an array containing the maximum value in each contiguous window of size k as it moves from left to right.',
    examples: [
      { input: 'nums = [1,3,-1,-3,5,3,6,7], k = 3', output: '[3,3,5,5,6,7]' },
      { input: 'nums = [1], k = 1', output: '[1]' },
    ],
    constraints: ['1 <= k <= nums.length <= 10^4'],
    hints: [
      'Maintain a monotonic deque (array of indices) whose values are strictly decreasing.',
      'Drop indices outside [i - k + 1, i] from the front; front of deque is always the window max.',
    ],
    starterCode:
      'function maxSlidingWindow(nums, k) {\n  // Return array of window maximums\n  \n}',
    testCases: [
      { input: [[1, 3, -1, -3, 5, 3, 6, 7], 3], expected: [3, 3, 5, 5, 6, 7] },
      { input: [[1], 1], expected: [1] },
      { input: [[9, 8, 7, 6], 2], expected: [9, 8, 7] },
      { input: [[4, -2], 2], expected: [4] },
      { input: [[2, 2, 2, 2], 2], expected: [2, 2, 2] },
    ],
  },

  // -------------------- RECURSION --------------------
  {
    id: 'rec-1',
    title: 'Factorial',
    topic: 'Recursion',
    difficulty: 'Easy',
    statement:
      'Given a non-negative integer n, return n! (the factorial of n). Note that 0! = 1.',
    examples: [
      { input: 'n = 5', output: '120' },
      { input: 'n = 0', output: '1' },
    ],
    constraints: ['0 <= n <= 12'],
    hints: ['Base case: if n <= 1 return 1.', 'Recursive step: return n * factorial(n - 1).'],
    starterCode: 'function factorial(n) {\n  // Return n!\n  \n}',
    testCases: [
      { input: [5], expected: 120 },
      { input: [0], expected: 1 },
      { input: [1], expected: 1 },
      { input: [7], expected: 5040 },
      { input: [10], expected: 3628800 },
    ],
  },
  {
    id: 'rec-2',
    title: 'Power Set (Subsets)',
    topic: 'Recursion',
    difficulty: 'Medium',
    statement:
      'Given an array of distinct integers nums, return all possible subsets (the power set) in the standard include/exclude backtracking order: first start with [], and at each index choose to include nums[i] recursively.',
    examples: [
      { input: 'nums = [1, 2]', output: '[[], [1], [1, 2], [2]]' },
      { input: 'nums = [0]', output: '[[], [0]]' },
    ],
    constraints: ['0 <= nums.length <= 8'],
    hints: [
      'Use a helper backtrack(start, path) that pushes [...path] to result first.',
      'Then loop i from start to nums.length - 1, push nums[i], recurse(i + 1), and pop.',
    ],
    starterCode: 'function subsets(nums) {\n  // Return array of all subsets\n  \n}',
    testCases: [
      { input: [[1, 2]], expected: [[], [1], [1, 2], [2]] },
      { input: [[0]], expected: [[], [0]] },
      { input: [[]], expected: [[]] },
      { input: [[1, 2, 3]], expected: [[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]] },
      { input: [[5, 9]], expected: [[], [5], [5, 9], [9]] },
    ],
  },
  {
    id: 'rec-3',
    title: 'Count N-Queens Solutions',
    topic: 'Recursion',
    difficulty: 'Hard',
    statement:
      'Given an integer n, return the number of distinct ways to place n queens on an n × n chessboard so that no two queens attack each other (same row, column, or diagonal).',
    examples: [
      { input: 'n = 4', output: '2' },
      { input: 'n = 1', output: '1' },
    ],
    constraints: ['1 <= n <= 9'],
    hints: [
      'Place one queen per row using backtracking.',
      'Track occupied columns, main diagonals (row - col), and anti-diagonals (row + col) using Sets.',
    ],
    starterCode:
      'function totalNQueens(n) {\n  // Return number of valid N-Queens arrangements\n  \n}',
    testCases: [
      { input: [4], expected: 2 },
      { input: [1], expected: 1 },
      { input: [2], expected: 0 },
      { input: [5], expected: 10 },
      { input: [8], expected: 92 },
    ],
  },

  // -------------------- TREES --------------------
  {
    id: 'tree-1',
    title: 'Maximum Depth of Binary Tree',
    topic: 'Trees',
    difficulty: 'Easy',
    statement:
      'A binary tree is represented as nested objects { val, left, right } (or null for empty nodes). Return its maximum depth (number of nodes along the longest path from root to leaf).',
    examples: [
      {
        input:
          'root = { val: 3, left: { val: 9, left: null, right: null }, right: { val: 20, left: null, right: null } }',
        output: '2',
      },
      { input: 'root = null', output: '0' },
    ],
    constraints: ['Number of nodes <= 5000'],
    hints: [
      'If root is null, depth is 0.',
      'Otherwise depth is 1 + Math.max(maxDepth(root.left), maxDepth(root.right)).',
    ],
    starterCode: 'function maxDepth(root) {\n  // root is { val, left, right } or null\n  \n}',
    testCases: [
      {
        input: [
          {
            val: 3,
            left: { val: 9, left: null, right: null },
            right: { val: 20, left: null, right: null },
          },
        ],
        expected: 2,
      },
      { input: [null], expected: 0 },
      { input: [{ val: 1, left: null, right: null }], expected: 1 },
      {
        input: [
          {
            val: 1,
            left: { val: 2, left: { val: 3, left: null, right: null }, right: null },
            right: null,
          },
        ],
        expected: 3,
      },
      {
        input: [
          {
            val: 1,
            left: null,
            right: {
              val: 2,
              left: null,
              right: { val: 3, left: null, right: { val: 4, left: null, right: null } },
            },
          },
        ],
        expected: 4,
      },
    ],
  },
  {
    id: 'tree-2',
    title: 'Level Order Traversal',
    topic: 'Trees',
    difficulty: 'Medium',
    statement:
      'Given the root of a binary tree ({ val, left, right } or null), return its level-order traversal as a 2D array of node values grouped level by level from left to right.',
    examples: [
      {
        input:
          'root = { val: 1, left: { val: 2, left: null, right: null }, right: { val: 3, left: null, right: null } }',
        output: '[[1], [2, 3]]',
      },
      { input: 'root = null', output: '[]' },
    ],
    constraints: ['Number of nodes <= 2000'],
    hints: [
      'Use BFS with a queue initialized with [root].',
      'At each iteration, process queue.length nodes for the current level and enqueue their non-null children.',
    ],
    starterCode: 'function levelOrder(root) {\n  // Return array of levels\n  \n}',
    testCases: [
      {
        input: [
          {
            val: 1,
            left: { val: 2, left: null, right: null },
            right: { val: 3, left: null, right: null },
          },
        ],
        expected: [[1], [2, 3]],
      },
      { input: [null], expected: [] },
      { input: [{ val: 7, left: null, right: null }], expected: [[7]] },
      {
        input: [
          {
            val: 3,
            left: { val: 9, left: null, right: null },
            right: {
              val: 20,
              left: { val: 15, left: null, right: null },
              right: { val: 7, left: null, right: null },
            },
          },
        ],
        expected: [[3], [9, 20], [15, 7]],
      },
      {
        input: [
          {
            val: 1,
            left: { val: 2, left: { val: 4, left: null, right: null }, right: null },
            right: null,
          },
        ],
        expected: [[1], [2], [4]],
      },
    ],
  },
  {
    id: 'tree-3',
    title: 'Diameter of Binary Tree',
    topic: 'Trees',
    difficulty: 'Hard',
    statement:
      'Given the root of a binary tree ({ val, left, right } or null), return the length of its diameter — the largest number of edges between any two nodes in the tree (not necessarily passing through the root).',
    examples: [
      { input: 'root = [1, 2, 3, 4, 5]', output: '3' },
      { input: 'root = [1, 2]', output: '1' },
    ],
    constraints: ['Number of nodes <= 5000'],
    hints: [
      'At every node, the longest path through that node has length leftHeight + rightHeight.',
      'Compute height recursively while updating a shared maxDiameter variable.',
    ],
    starterCode:
      'function diameterOfBinaryTree(root) {\n  // Return diameter in number of edges\n  \n}',
    testCases: [
      {
        input: [
          {
            val: 1,
            left: {
              val: 2,
              left: { val: 4, left: null, right: null },
              right: { val: 5, left: null, right: null },
            },
            right: { val: 3, left: null, right: null },
          },
        ],
        expected: 3,
      },
      { input: [{ val: 1, left: { val: 2, left: null, right: null }, right: null }], expected: 1 },
      { input: [null], expected: 0 },
      { input: [{ val: 1, left: null, right: null }], expected: 0 },
      {
        input: [
          {
            val: 1,
            left: {
              val: 2,
              left: { val: 3, left: { val: 4, left: null, right: null }, right: null },
              right: { val: 5, left: null, right: { val: 6, left: null, right: null } },
            },
            right: null,
          },
        ],
        expected: 4,
      },
    ],
  },

  // -------------------- GRAPHS --------------------
  {
    id: 'graph-1',
    title: 'Find Path in Undirected Graph',
    topic: 'Graphs',
    difficulty: 'Easy',
    statement:
      'Given n vertices labeled 0 to n - 1, an array of undirected edges [u, v], a source, and a destination, return true if there is a valid path from source to destination.',
    examples: [
      { input: 'n = 3, edges = [[0,1],[1,2]], source = 0, dest = 2', output: 'true' },
      { input: 'n = 4, edges = [[0,1],[2,3]], source = 0, dest = 3', output: 'false' },
    ],
    constraints: ['1 <= n <= 2000'],
    hints: [
      'Build an adjacency list from edges (remember undirected means u->v and v->u).',
      'Run BFS or DFS from source with a visited Set and check if dest is reached.',
    ],
    starterCode:
      'function validPath(n, edges, source, dest) {\n  // Return true if a path exists\n  \n}',
    testCases: [
      { input: [3, [[0, 1], [1, 2]], 0, 2], expected: true },
      { input: [4, [[0, 1], [2, 3]], 0, 3], expected: false },
      { input: [1, [], 0, 0], expected: true },
      { input: [5, [[0, 1], [1, 2], [2, 3], [3, 4]], 4, 0], expected: true },
      { input: [5, [[0, 1], [1, 2], [3, 4]], 0, 4], expected: false },
    ],
  },
  {
    id: 'graph-2',
    title: 'Number of Islands',
    topic: 'Graphs',
    difficulty: 'Medium',
    statement:
      "Given an m × n 2D grid of '1's (land) and '0's (water), return the number of islands. An island is formed by connecting adjacent lands horizontally or vertically.",
    examples: [
      { input: 'grid = [["1","1","0"],["1","0","0"],["0","0","1"]]', output: '2' },
      { input: 'grid = [["0","0"],["0","0"]]', output: '0' },
    ],
    constraints: ['1 <= m, n <= 100'],
    hints: [
      "Scan every cell; when you find '1', increment count and flood-fill its connected '1's.",
      "Mark visited land cells as '0' (or use a visited matrix) so they aren't counted again.",
    ],
    starterCode: 'function numIslands(grid) {\n  // Return number of islands\n  \n}',
    testCases: [
      {
        input: [
          [
            ['1', '1', '0'],
            ['1', '0', '0'],
            ['0', '0', '1'],
          ],
        ],
        expected: 2,
      },
      {
        input: [
          [
            ['0', '0'],
            ['0', '0'],
          ],
        ],
        expected: 0,
      },
      {
        input: [
          [
            ['1', '1', '1'],
            ['0', '1', '0'],
            ['1', '1', '1'],
          ],
        ],
        expected: 1,
      },
      {
        input: [
          [
            ['1', '0', '1'],
            ['0', '1', '0'],
            ['1', '0', '1'],
          ],
        ],
        expected: 5,
      },
      { input: [[['1']]], expected: 1 },
    ],
  },
  {
    id: 'graph-3',
    title: 'Course Schedule (Cycle Detection)',
    topic: 'Graphs',
    difficulty: 'Hard',
    statement:
      'There are numCourses courses labeled 0 to numCourses - 1. Given prerequisites where [a, b] means you must take course b before course a, return true if you can finish all courses (no cycle in the dependency graph).',
    examples: [
      { input: 'numCourses = 2, prerequisites = [[1, 0]]', output: 'true' },
      { input: 'numCourses = 2, prerequisites = [[1, 0], [0, 1]]', output: 'false' },
    ],
    constraints: ['1 <= numCourses <= 2000'],
    hints: [
      "Use Kahn's algorithm (BFS topological sort) with in-degree counts.",
      'If the number of processed courses equals numCourses, there is no cycle.',
    ],
    starterCode:
      'function canFinish(numCourses, prerequisites) {\n  // Return true if all courses can be completed\n  \n}',
    testCases: [
      { input: [2, [[1, 0]]], expected: true },
      { input: [2, [[1, 0], [0, 1]]], expected: false },
      { input: [4, [[1, 0], [2, 1], [3, 2]]], expected: true },
      { input: [3, [[0, 1], [1, 2], [2, 0]]], expected: false },
      { input: [3, []], expected: true },
    ],
  },

  // -------------------- SORTING --------------------
  {
    id: 'sort-1',
    title: 'Sort Colors (0s, 1s, 2s)',
    topic: 'Sorting',
    difficulty: 'Easy',
    statement:
      'Given an array nums containing only 0, 1, and 2, return a sorted array with all 0s first, then 1s, then 2s.',
    examples: [
      { input: 'nums = [2, 0, 2, 1, 1, 0]', output: '[0, 0, 1, 1, 2, 2]' },
      { input: 'nums = [2, 0, 1]', output: '[0, 1, 2]' },
    ],
    constraints: ['1 <= nums.length <= 10^4'],
    hints: [
      'Try Dutch National Flag three-pointer partitioning (low, mid, high) in O(n) time.',
      'Counting 0s, 1s, and 2s also works in O(n).',
    ],
    starterCode: 'function sortColors(nums) {\n  // Return sorted array of 0s, 1s, and 2s\n  \n}',
    testCases: [
      { input: [[2, 0, 2, 1, 1, 0]], expected: [0, 0, 1, 1, 2, 2] },
      { input: [[2, 0, 1]], expected: [0, 1, 2] },
      { input: [[0]], expected: [0] },
      { input: [[2, 2, 1, 1, 0, 0]], expected: [0, 0, 1, 1, 2, 2] },
      { input: [[1, 0, 1, 2]], expected: [0, 1, 1, 2] },
    ],
  },
  {
    id: 'sort-2',
    title: 'Merge Overlapping Intervals',
    topic: 'Sorting',
    difficulty: 'Medium',
    statement:
      'Given an array of intervals [start, end], merge all overlapping intervals and return an array of non-overlapping intervals sorted by start time.',
    examples: [
      { input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]' },
      { input: 'intervals = [[1,4],[4,5]]', output: '[[1,5]]' },
    ],
    constraints: ['1 <= intervals.length <= 10^4'],
    hints: [
      'Sort intervals by start value ascending first.',
      "Compare each interval's start with the end of the last merged interval.",
    ],
    starterCode: 'function mergeIntervals(intervals) {\n  // Return merged intervals\n  \n}',
    testCases: [
      {
        input: [
          [
            [1, 3],
            [2, 6],
            [8, 10],
            [15, 18],
          ],
        ],
        expected: [
          [1, 6],
          [8, 10],
          [15, 18],
        ],
      },
      {
        input: [
          [
            [1, 4],
            [4, 5],
          ],
        ],
        expected: [[1, 5]],
      },
      {
        input: [
          [
            [5, 7],
            [1, 3],
          ],
        ],
        expected: [
          [1, 3],
          [5, 7],
        ],
      },
      {
        input: [
          [
            [1, 10],
            [2, 3],
            [4, 8],
          ],
        ],
        expected: [[1, 10]],
      },
      { input: [[[2, 3]]], expected: [[2, 3]] },
    ],
  },
  {
    id: 'sort-3',
    title: 'Count Inversions',
    topic: 'Sorting',
    difficulty: 'Hard',
    statement:
      'Given an integer array nums, return the number of inversions: pairs (i, j) such that i < j and nums[i] > nums[j].',
    examples: [
      { input: 'nums = [2, 4, 1, 3, 5]', output: '3' },
      { input: 'nums = [1, 2, 3]', output: '0' },
    ],
    constraints: ['0 <= nums.length <= 10^4'],
    hints: [
      'Modify Merge Sort: whenever an element from the right half is placed before the left half, add remaining left-half elements to the inversion count.',
    ],
    starterCode: 'function countInversions(nums) {\n  // Return total inversion count\n  \n}',
    testCases: [
      { input: [[2, 4, 1, 3, 5]], expected: 3 },
      { input: [[1, 2, 3]], expected: 0 },
      { input: [[5, 4, 3, 2, 1]], expected: 10 },
      { input: [[1]], expected: 0 },
      { input: [[3, 1, 2]], expected: 2 },
    ],
  },

  // -------------------- BINARY SEARCH --------------------
  {
    id: 'bs-1',
    title: 'Classic Binary Search',
    topic: 'Binary Search',
    difficulty: 'Easy',
    statement:
      'Given a sorted ascending array of unique integers nums and a target integer, return the index of target if found, otherwise return -1.',
    examples: [
      { input: 'nums = [-1,0,3,5,9,12], target = 9', output: '4' },
      { input: 'nums = [-1,0,3,5,9,12], target = 2', output: '-1' },
    ],
    constraints: ['1 <= nums.length <= 10^4', 'O(log n) target runtime'],
    hints: [
      'Keep lo = 0 and hi = nums.length - 1, compute mid = Math.floor((lo + hi) / 2).',
      'Narrow to right half when nums[mid] < target, or left half when nums[mid] > target.',
    ],
    starterCode:
      'function binarySearch(nums, target) {\n  // Return index of target or -1\n  \n}',
    testCases: [
      { input: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
      { input: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
      { input: [[5], 5], expected: 0 },
      { input: [[1, 3, 5, 7], 1], expected: 0 },
      { input: [[1, 3, 5, 7], 7], expected: 3 },
    ],
  },
  {
    id: 'bs-2',
    title: 'Search in Rotated Sorted Array',
    topic: 'Binary Search',
    difficulty: 'Medium',
    statement:
      'An ascending array of distinct integers was rotated at an unknown pivot (e.g. [4,5,6,7,0,1,2]). Return the index of target, or -1 if it is not present.',
    examples: [
      { input: 'nums = [4,5,6,7,0,1,2], target = 0', output: '4' },
      { input: 'nums = [4,5,6,7,0,1,2], target = 3', output: '-1' },
    ],
    constraints: ['1 <= nums.length <= 10^4'],
    hints: [
      'At every mid, at least one half ([lo..mid] or [mid..hi]) is strictly sorted.',
      'Check if target lies within the sorted half to decide which side to keep.',
    ],
    starterCode:
      'function searchRotated(nums, target) {\n  // Return index of target or -1\n  \n}',
    testCases: [
      { input: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4 },
      { input: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1 },
      { input: [[1], 0], expected: -1 },
      { input: [[6, 7, 1, 2, 3, 4, 5], 6], expected: 0 },
      { input: [[3, 1], 1], expected: 1 },
    ],
  },
  {
    id: 'bs-3',
    title: 'Median of Two Sorted Arrays',
    topic: 'Binary Search',
    difficulty: 'Hard',
    statement:
      'Given two sorted arrays nums1 and nums2 of integers, return the median of the two sorted arrays combined.',
    examples: [
      { input: 'nums1 = [1, 3], nums2 = [2]', output: '2' },
      { input: 'nums1 = [1, 2], nums2 = [3, 4]', output: '2.5' },
    ],
    constraints: ['0 <= nums1.length, nums2.length <= 10^4', 'Combined length >= 1'],
    hints: [
      'Binary search the partition index on the shorter array so left halves have (m+n+1)/2 elements.',
      'Ensure maxLeftA <= minRightB and maxLeftB <= minRightA.',
    ],
    starterCode:
      'function findMedianSortedArrays(nums1, nums2) {\n  // Return median as a number\n  \n}',
    testCases: [
      { input: [[1, 3], [2]], expected: 2 },
      { input: [[1, 2], [3, 4]], expected: 2.5 },
      { input: [[], [1]], expected: 1 },
      { input: [[0, 0], [0, 0]], expected: 0 },
      { input: [[1, 4, 7], [2, 3, 5, 6]], expected: 4 },
    ],
  },

  // -------------------- DYNAMIC PROGRAMMING --------------------
  {
    id: 'dp-1',
    title: 'Climbing Stairs',
    topic: 'Dynamic Programming',
    difficulty: 'Easy',
    statement:
      'You are climbing a staircase with n steps. Each time you can climb either 1 or 2 steps. Return how many distinct ways you can reach the top.',
    examples: [
      { input: 'n = 3', output: '3' },
      { input: 'n = 5', output: '8' },
    ],
    constraints: ['1 <= n <= 45'],
    hints: [
      'ways(n) = ways(n - 1) + ways(n - 2), with ways(1) = 1 and ways(2) = 2.',
      'Compute iteratively in O(n) time and O(1) space.',
    ],
    starterCode: 'function climbStairs(n) {\n  // Return number of distinct ways\n  \n}',
    testCases: [
      { input: [3], expected: 3 },
      { input: [5], expected: 8 },
      { input: [1], expected: 1 },
      { input: [2], expected: 2 },
      { input: [10], expected: 89 },
    ],
  },
  {
    id: 'dp-2',
    title: 'Coin Change (Minimum Coins)',
    topic: 'Dynamic Programming',
    difficulty: 'Medium',
    statement:
      'Given an array of coin denominations coins and a target amount, return the fewest number of coins needed to make up that amount. If it cannot be made, return -1.',
    examples: [
      { input: 'coins = [1, 2, 5], amount = 11', output: '3' },
      { input: 'coins = [2], amount = 3', output: '-1' },
    ],
    constraints: ['0 <= amount <= 10^4', '1 <= coins.length <= 12'],
    hints: [
      'Create dp array of size amount + 1 filled with Infinity, with dp[0] = 0.',
      'For each a from 1 to amount, dp[a] = min(dp[a], dp[a - coin] + 1) for each coin <= a.',
    ],
    starterCode:
      'function coinChange(coins, amount) {\n  // Return minimum number of coins or -1\n  \n}',
    testCases: [
      { input: [[1, 2, 5], 11], expected: 3 },
      { input: [[2], 3], expected: -1 },
      { input: [[1], 0], expected: 0 },
      { input: [[1, 3, 4], 6], expected: 2 },
      { input: [[2, 5, 10], 27], expected: 4 },
    ],
  },
  {
    id: 'dp-3',
    title: 'Edit Distance',
    topic: 'Dynamic Programming',
    difficulty: 'Hard',
    statement:
      'Given two strings word1 and word2, return the minimum number of operations (insert, delete, or replace one character) required to convert word1 into word2.',
    examples: [
      { input: 'word1 = "horse", word2 = "ros"', output: '3' },
      { input: 'word1 = "intention", word2 = "execution"', output: '5' },
    ],
    constraints: ['0 <= word1.length, word2.length <= 300'],
    hints: [
      'Let dp[i][j] be the edit distance between word1[0..i) and word2[0..j).',
      'If chars match, dp[i][j] = dp[i-1][j-1]; else 1 + min(insert, delete, replace).',
    ],
    starterCode: 'function minDistance(word1, word2) {\n  // Return minimum edit distance\n  \n}',
    testCases: [
      { input: ['horse', 'ros'], expected: 3 },
      { input: ['intention', 'execution'], expected: 5 },
      { input: ['', 'abc'], expected: 3 },
      { input: ['same', 'same'], expected: 0 },
      { input: ['kitten', 'sitting'], expected: 3 },
    ],
  },
];
