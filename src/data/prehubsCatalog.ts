export type PrehubsDifficulty = 'Easy' | 'Medium' | 'Hard';
export type PrehubsTrack = 'Beginner' | 'DSA';
export type PrehubsLangId =
  | 'python'
  | 'c'
  | 'cpp'
  | 'java'
  | 'rust'
  | 'javascript'
  | 'go'
  | 'csharp'
  | 'typescript'
  | 'kotlin';

export interface PrehubsProblem {
  id: number;
  title: string;
  track: PrehubsTrack;
  concept: string;
  folderId: string;
  difficulty: PrehubsDifficulty;
  desc: string;
  examples: Array<{ input: string; output: string }>;
  constraints: string[];
  expectedToken: string | null;
}

export interface DsaFolderInfo {
  id: string;
  name: string;
  count: number;
  icon:
    | 'layout-grid'
    | 'type'
    | 'link'
    | 'layers'
    | 'git-fork'
    | 'share-2'
    | 'grid'
    | 'repeat'
    | 'arrow-up-down'
    | 'binary';
  desc: string;
}

export const PREHUBS_LANGUAGES: Array<{ id: PrehubsLangId; name: string }> = [
  { id: 'python', name: 'Python' },
  { id: 'c', name: 'C' },
  { id: 'cpp', name: 'C++' },
  { id: 'java', name: 'Java' },
  { id: 'rust', name: 'Rust' },
  { id: 'javascript', name: 'JavaScript' },
  { id: 'go', name: 'Go' },
  { id: 'csharp', name: 'C#' },
  { id: 'typescript', name: 'TypeScript' },
  { id: 'kotlin', name: 'Kotlin' },
];

const BEGINNER_TEMPLATES = [
  {
    title: 'Print Hello World',
    diff: 'Easy',
    concept: 'Output Basics',
    desc: 'Write a program that prints "Hello World" to standard output.',
    exIn: 'None',
    exOut: 'Hello World',
    expectedToken: 'Hello World',
  },
  {
    title: 'Assign a = 5 and Print a',
    diff: 'Easy',
    concept: 'Variables',
    desc: 'Declare a variable named a, assign it the integer value 5, and print its value.',
    exIn: 'None',
    exOut: '5',
    expectedToken: '5',
  },
  {
    title: 'Print Your Name & Age',
    diff: 'Easy',
    concept: 'Variables',
    desc: 'Store a name and age in two variables and print them on separate lines.',
    exIn: 'None',
    exOut: 'Prehubs\\n20',
    expectedToken: '20',
  },
  {
    title: 'Sum of Two Integers',
    diff: 'Easy',
    concept: 'Arithmetic',
    desc: 'Given two integers a = 7 and b = 3, compute and print their sum.',
    exIn: 'a = 7, b = 3',
    exOut: '10',
    expectedToken: '10',
  },
  {
    title: 'Swap Two Variables',
    diff: 'Easy',
    concept: 'Variables',
    desc: 'Swap the values of two variables x and y and print the updated values.',
    exIn: 'x = 4, y = 9',
    exOut: '9 4',
    expectedToken: '9',
  },
  {
    title: 'Check Even or Odd',
    diff: 'Easy',
    concept: 'Conditionals',
    desc: 'Determine whether an integer n is Even or Odd.',
    exIn: 'n = 14',
    exOut: 'Even',
    expectedToken: 'Even',
  },
  {
    title: 'Maximum of Two Numbers',
    diff: 'Easy',
    concept: 'Conditionals',
    desc: 'Read two integers and output the larger one.',
    exIn: '12 25',
    exOut: '25',
    expectedToken: '25',
  },
  {
    title: 'Celsius to Fahrenheit',
    diff: 'Easy',
    concept: 'Arithmetic',
    desc: 'Convert a temperature from Celsius to Fahrenheit using (C * 9/5) + 32.',
    exIn: 'C = 25',
    exOut: '77',
    expectedToken: '77',
  },
  {
    title: 'Print 1 to N Using Loop',
    diff: 'Easy',
    concept: 'Loops',
    desc: 'Use a for loop to print numbers from 1 to N.',
    exIn: 'N = 5',
    exOut: '1 2 3 4 5',
    expectedToken: '5',
  },
  {
    title: 'Factorial of a Number',
    diff: 'Medium',
    concept: 'Loops',
    desc: 'Compute N! iteratively using a loop.',
    exIn: 'N = 5',
    exOut: '120',
    expectedToken: '120',
  },
  {
    title: 'Reverse a Number',
    diff: 'Medium',
    concept: 'Loops',
    desc: 'Reverse the digits of a given positive integer.',
    exIn: 'n = 1234',
    exOut: '4321',
    expectedToken: '4321',
  },
  {
    title: 'Check Prime Number',
    diff: 'Medium',
    concept: 'Conditionals',
    desc: 'Return true if n is a prime number, otherwise false.',
    exIn: 'n = 17',
    exOut: 'true',
    expectedToken: 'true',
  },
  {
    title: 'Fibonacci Series up to N',
    diff: 'Medium',
    concept: 'Loops',
    desc: 'Print the first N terms of the Fibonacci sequence.',
    exIn: 'N = 6',
    exOut: '0 1 1 2 3 5',
    expectedToken: '5',
  },
  {
    title: 'Count Digits in Integer',
    diff: 'Medium',
    concept: 'Loops',
    desc: 'Count the total number of digits in an integer.',
    exIn: 'n = 90812',
    exOut: '5',
    expectedToken: '5',
  },
  {
    title: 'Armstrong Number Check',
    diff: 'Hard',
    concept: 'Loops',
    desc: 'Verify if a 3-digit number equals the sum of cubes of its digits.',
    exIn: 'n = 153',
    exOut: 'true',
    expectedToken: 'true',
  },
  {
    title: 'Hollow Pyramid Pattern',
    diff: 'Hard',
    concept: 'Loops',
    desc: 'Print a centered hollow star pyramid of height N.',
    exIn: 'N = 4',
    exOut: '   *\\n  * *\\n *   *\\n*******',
    expectedToken: '*',
  },
];

export const DSA_FOLDERS: DsaFolderInfo[] = [
  {
    id: 'arrays',
    name: 'Arrays & Hashing',
    count: 90,
    icon: 'layout-grid',
    desc: 'Prefix sums, hash maps, frequency counters, and in-place array transforms.',
  },
  {
    id: 'strings',
    name: 'Strings',
    count: 75,
    icon: 'type',
    desc: 'Two-pointer palindromes, anagrams, rolling hashes, and KMP pattern matching.',
  },
  {
    id: 'linked-lists',
    name: 'Linked Lists',
    count: 65,
    icon: 'link',
    desc: 'Fast/slow pointers, cycle detection, reversal, and LRU cache structures.',
  },
  {
    id: 'stack-queue',
    name: 'Stack & Queue',
    count: 65,
    icon: 'layers',
    desc: 'Monotonic stacks, sliding window deque, and expression evaluation.',
  },
  {
    id: 'trees',
    name: 'Trees & BST',
    count: 85,
    icon: 'git-fork',
    desc: 'DFS traversals, BFS level order, LCA, and balanced binary search trees.',
  },
  {
    id: 'graphs',
    name: 'Graphs',
    count: 85,
    icon: 'share-2',
    desc: 'Dijkstra, topological sort, union-find, and strongly connected components.',
  },
  {
    id: 'dp',
    name: 'Dynamic Programming',
    count: 95,
    icon: 'grid',
    desc: 'Memoization, 1D/2D tabulation, knapsack, and state-machine transitions.',
  },
  {
    id: 'recursion',
    name: 'Recursion & Backtracking',
    count: 65,
    icon: 'repeat',
    desc: 'Permutations, subsets, N-Queens, and constraint-pruned search.',
  },
  {
    id: 'sorting',
    name: 'Sorting & Searching',
    count: 65,
    icon: 'arrow-up-down',
    desc: 'Binary search on answer, merge sort inversions, and quickselect.',
  },
  {
    id: 'bits',
    name: 'Bit Manipulation',
    count: 50,
    icon: 'binary',
    desc: 'XOR tricks, bitmask DP, popcount, and power-of-two invariants.',
  },
];

const DSA_TITLES_BY_FOLDER: Record<string, string[]> = {
  arrays: [
    'Two Sum',
    'Contains Duplicate',
    'Group Anagrams',
    'Top K Frequent Elements',
    'Product of Array Except Self',
    'Longest Consecutive Sequence',
    'Subarray Sum Equals K',
    'Encode and Decode Strings',
  ],
  strings: [
    'Valid Anagram',
    'Valid Palindrome',
    'Longest Substring Without Repeating',
    'Minimum Window Substring',
    'Longest Palindromic Substring',
    'String Compression',
  ],
  'linked-lists': [
    'Reverse Linked List',
    'Merge Two Sorted Lists',
    'Linked List Cycle',
    'Remove Nth Node From End',
    'Reorder List',
    'LRU Cache',
  ],
  'stack-queue': [
    'Valid Parentheses',
    'Min Stack',
    'Evaluate Reverse Polish Notation',
    'Daily Temperatures',
    'Largest Rectangle in Histogram',
    'Sliding Window Maximum',
  ],
  trees: [
    'Invert Binary Tree',
    'Maximum Depth of Binary Tree',
    'Binary Tree Level Order Traversal',
    'Validate Binary Search Tree',
    'Lowest Common Ancestor of BST',
    'Serialize and Deserialize Binary Tree',
  ],
  graphs: [
    'Number of Islands',
    'Clone Graph',
    'Course Schedule',
    'Pacific Atlantic Water Flow',
    'Network Delay Time',
    'Word Ladder',
  ],
  dp: [
    'Climbing Stairs',
    'House Robber',
    'Coin Change',
    'Longest Increasing Subsequence',
    'Edit Distance',
    '0/1 Knapsack',
    'Burst Balloons',
  ],
  recursion: [
    'Subsets',
    'Combination Sum',
    'Permutations',
    'Word Search',
    'N-Queens',
    'Sudoku Solver',
  ],
  sorting: [
    'Binary Search',
    'Search in Rotated Sorted Array',
    'Find Minimum in Rotated Array',
    'Koko Eating Bananas',
    'Median of Two Sorted Arrays',
    'Merge Intervals',
  ],
  bits: [
    'Single Number',
    'Number of 1 Bits',
    'Counting Bits',
    'Reverse Bits',
    'Missing Number',
    'Sum of Two Integers',
  ],
};

function buildCatalog(): PrehubsProblem[] {
  const list: PrehubsProblem[] = [];

  // Exact 60 Beginner Problems: 25 Easy, 20 Medium, 15 Hard
  for (let i = 1; i <= 60; i++) {
    let diff: PrehubsDifficulty = 'Easy';
    if (i > 25 && i <= 45) diff = 'Medium';
    else if (i > 45) diff = 'Hard';

    const tpl = BEGINNER_TEMPLATES[(i - 1) % BEGINNER_TEMPLATES.length];
    const suffix = i <= BEGINNER_TEMPLATES.length ? '' : ` — Practice #${i}`;
    list.push({
      id: i,
      title: `${tpl.title}${suffix}`,
      track: 'Beginner',
      concept: tpl.concept,
      folderId: 'beginner',
      difficulty: diff,
      desc: tpl.desc,
      examples: [{ input: tpl.exIn, output: tpl.exOut }],
      constraints: ['Time Limit: 1000 ms', 'Memory Limit: 256 MB'],
      expectedToken: tpl.expectedToken,
    });
  }

  // Exact 740 DSA Problems (IDs 61 to 800)
  let currentId = 61;
  DSA_FOLDERS.forEach((folder) => {
    const baseTitles = DSA_TITLES_BY_FOLDER[folder.id];
    for (let k = 0; k < folder.count; k++) {
      const ratio = k / folder.count;
      const diff: PrehubsDifficulty = ratio < 0.32 ? 'Easy' : ratio < 0.76 ? 'Medium' : 'Hard';
      const baseTitle = baseTitles[k % baseTitles.length];
      const variant = k < baseTitles.length ? '' : ` ${Math.floor(k / baseTitles.length) + 1}`;
      list.push({
        id: currentId++,
        title: `${baseTitle}${variant}`,
        track: 'DSA',
        concept: folder.name,
        folderId: folder.id,
        difficulty: diff,
        desc: `Solve "${baseTitle}${variant}" using optimal ${folder.name} techniques. Analyze time and space complexity to pass all hidden edge cases.`,
        examples: [
          { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]' },
          { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]' },
        ],
        constraints: [
          '1 <= n <= 10^5',
          'Expected Time Complexity: O(n) or O(n log n)',
          'Memory Limit: 256 MB',
        ],
        expectedToken: null,
      });
    }
  });

  return list;
}

export const PREHUBS_PROBLEMS: PrehubsProblem[] = buildCatalog();

export const TOPIC_FILTERS: string[] = [
  'All',
  'Beginner • Normal',
  ...DSA_FOLDERS.map((f) => f.name),
];

export function getBoilerplate(problem: PrehubsProblem, lang: PrehubsLangId): string {
  const isHello = problem.id === 1;
  const isAssignA = problem.id === 2;
  const map: Record<PrehubsLangId, string> = {
    python: isHello
      ? `# Prehubs Problem #1: Print Hello World\nprint("Hello World")`
      : isAssignA
      ? `# Prehubs Problem #2: Assign a = 5 and print a\na = 5\nprint(a)`
      : `# ${problem.id}. ${problem.title} (${problem.track})\ndef solve():\n    # Write your solution here\n    return True\n\nif __name__ == "__main__":\n    print(solve())`,
    c: isHello
      ? `#include <stdio.h>\n\nint main() {\n    printf("Hello World\\n");\n    return 0;\n}`
      : `#include <stdio.h>\n\nint main() {\n    // ${problem.id}. ${problem.title}\n    int a = 5;\n    printf("%d\\n", a);\n    return 0;\n}`,
    cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // ${problem.id}. ${problem.title}\n    ${
      isHello ? 'cout << "Hello World" << endl;' : 'int a = 5;\n    cout << a << endl;'
    }\n    return 0;\n}`,
    java: `public class Main {\n    public static void main(String[] args) {\n        // ${problem.id}. ${problem.title}\n        ${
      isHello
        ? 'System.out.println("Hello World");'
        : 'int a = 5;\n        System.out.println(a);'
    }\n    }\n}`,
    rust: `fn main() {\n    // ${problem.id}. ${problem.title}\n    ${
      isHello ? 'println!("Hello World");' : 'let a = 5;\n    println!("{}", a);'
    }\n}`,
    javascript: `// ${problem.id}. ${problem.title}\nfunction solve() {\n  ${
      isHello ? 'console.log("Hello World");' : 'const a = 5;\n  console.log(a);'
    }\n}\nsolve();`,
    go: `package main\nimport "fmt"\n\nfunc main() {\n    // ${problem.id}. ${problem.title}\n    ${
      isHello ? 'fmt.Println("Hello World")' : 'a := 5\n    fmt.Println(a)'
    }\n}`,
    csharp: `using System;\n\nclass Program {\n    static void Main() {\n        // ${problem.id}. ${problem.title}\n        ${
      isHello
        ? 'Console.WriteLine("Hello World");'
        : 'int a = 5;\n        Console.WriteLine(a);'
    }\n    }\n}`,
    typescript: `// ${problem.id}. ${problem.title}\nfunction solve(): void {\n  ${
      isHello ? 'console.log("Hello World");' : 'const a: number = 5;\n  console.log(a);'
    }\n}\nsolve();`,
    kotlin: `fun main() {\n    // ${problem.id}. ${problem.title}\n    ${
      isHello ? 'println("Hello World")' : 'val a = 5\n    println(a)'
    }\n}`,
  };
  return map[lang] || map.python;
}
