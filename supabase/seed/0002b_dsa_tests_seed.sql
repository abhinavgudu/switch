-- SwitchReady Seed 0002B: 82 DSA Problems + 3 Curated Knowledge Tests
-- 3. DSA PROBLEM BANK (82 Original Problems across all patterns & difficulties)
-- -----------------------------------------------------------------------------
insert into public.coding_problems (slug, title, topic_category, pattern, difficulty, summary, constraints_text, example_io, hint, target_time_complexity, target_space_complexity, week_number, sort_order) values
  -- Arrays & Hashing (10)
  ('two-sum-indices', 'Find Two Indices Summing to Target', 'Arrays', 'Hashing', 'easy', 'Given an unsorted integer array and a target, return indices of two distinct elements summing to target.', '2 <= n <= 10^5', 'nums=[2,7,11,15], target=9 -> [0,1]', 'Store seen value -> index in a HashMap while scanning once.', 'O(n)', 'O(n)', 1, 1),
  ('detect-duplicate', 'Contains Duplicate Value', 'Arrays', 'Hashing', 'easy', 'Return true if any integer appears at least twice in the array.', '1 <= n <= 10^5', '[1,2,3,1] -> true', 'Use a HashSet and stop on first existing membership.', 'O(n)', 'O(n)', 1, 2),
  ('product-except-self', 'Product of Array Except Self', 'Arrays', 'Prefix/Suffix', 'medium', 'Return array where output[i] equals product of all elements except nums[i] without division.', '2 <= n <= 10^5', '[1,2,3,4] -> [24,12,8,6]', 'Do a prefix product pass left-to-right then suffix multiplier right-to-left.', 'O(n)', 'O(1) extra', 1, 3),
  ('group-anagrams-list', 'Group Words by Anagram Class', 'Hashing', 'Frequency Signature', 'medium', 'Partition an array of lowercase strings into groups that share identical character counts.', '1 <= n <= 10^4', '["eat","tea","tan","ate","nat","bat"] -> 3 groups', 'Key by 26-letter frequency string or sorted characters.', 'O(n * k)', 'O(n * k)', 1, 4),
  ('top-k-frequent-nums', 'Top K Most Frequent Elements', 'Hashing', 'Bucket Sort / Heap', 'medium', 'Return the k integers with highest frequency in any order.', '1 <= k <= unique <= 10^5', '[1,1,1,2,2,3], k=2 -> [1,2]', 'Bucket elements by frequency (0..n) for linear time.', 'O(n)', 'O(n)', 1, 5),
  ('longest-consecutive-run', 'Longest Consecutive Integer Streak', 'Hashing', 'HashSet Expansion', 'medium', 'Find length of longest consecutive integer sequence in an unsorted array in linear time.', '0 <= n <= 10^5', '[100,4,200,1,3,2] -> 4', 'Start counting only from numbers where (num - 1) is NOT in the set.', 'O(n)', 'O(n)', 1, 6),
  ('subarray-sum-equals-k', 'Count Subarrays Summing to K', 'Arrays', 'Prefix Sum + HashMap', 'medium', 'Count contiguous subarrays whose elements sum to k (array may include negatives).', '1 <= n <= 2*10^4', '[1,1,1], k=2 -> 2', 'Track running prefixSum frequency map seeded with {0:1}.', 'O(n)', 'O(n)', 1, 7),
  ('kadane-max-subarray', 'Maximum Sum Contiguous Subarray', 'Arrays', 'Kadane Algorithm', 'medium', 'Find the largest sum of any non-empty contiguous subarray.', '1 <= n <= 10^5', '[-2,1,-3,4,-1,2,1,-5,4] -> 6', 'Reset running sum when current element alone beats extending.', 'O(n)', 'O(1)', 1, 8),
  ('merge-overlapping-intervals', 'Merge Overlapping Intervals', 'Arrays', 'Sorting + Intervals', 'medium', 'Merge all overlapping [start, end] intervals and return disjoint intervals.', '1 <= n <= 10^4', '[[1,3],[2,6],[8,10]] -> [[1,6],[8,10]]', 'Sort by start time and merge if current.start <= prev.end.', 'O(n log n)', 'O(n)', 1, 9),
  ('first-missing-positive-int', 'Smallest Missing Positive Integer', 'Arrays', 'Cyclic Index Placement', 'hard', 'Find the smallest positive integer absent from an unsorted array in O(n) time and O(1) space.', '1 <= n <= 10^5', '[3,4,-1,1] -> 2', 'Swap each value v in [1..n] to index v-1.', 'O(n)', 'O(1)', 1, 10),

  -- Strings (6)
  ('valid-anagram-check', 'Check Two Strings Are Anagrams', 'Strings', 'Frequency Array', 'easy', 'Return true if string t is a character permutation of string s.', '1 <= len <= 5*10^4', '"anagram", "nagaram" -> true', 'Single int[26] array incrementing for s and decrementing for t.', 'O(n)', 'O(1)', 1, 11),
  ('valid-palindrome-clean', 'Alphanumeric Palindrome Check', 'Strings', 'Two Pointers', 'easy', 'Check whether string reads identically forward/backward ignoring punctuation and case.', '1 <= len <= 2*10^5', '"A man, a plan, a canal: Panama" -> true', 'Advance two pointers skipping non-alphanumerics.', 'O(n)', 'O(1)', 1, 12),
  ('longest-palindromic-sub', 'Longest Palindromic Substring', 'Strings', 'Expand Around Center', 'medium', 'Return the longest palindromic contiguous substring.', '1 <= len <= 1000', '"babad" -> "bab"', 'Expand odd and even centers from each index.', 'O(n^2)', 'O(1)', 1, 13),
  ('encode-decode-string-list', 'Length-Prefixed String Serialization', 'Strings', 'Framing Protocol', 'medium', 'Encode a list of arbitrary strings into one string and decode it losslessly.', 'Any UTF chars', '["a#b","c"] -> ["a#b","c"]', 'Prefix each string with length + delimiter (e.g., 3#a#b).', 'O(N)', 'O(N)', 1, 14),
  ('string-compression-inplace', 'Run-Length String Compression', 'Strings', 'Two Pointers', 'medium', 'Compress repeated consecutive characters in-place returning new length.', '1 <= len <= 2000', '["a","a","b","b","c","c","c"] -> 6', 'Use separate read and write indices.', 'O(n)', 'O(1)', 1, 15),
  ('word-pattern-bijection', 'Bijective Word Pattern Match', 'Strings', 'Dual HashMap', 'easy', 'Verify a pattern string maps 1-to-1 onto space-separated words.', '1 <= len <= 300', '"abba", "dog cat cat dog" -> true', 'Check both char->word and word->char maps.', 'O(n)', 'O(n)', 1, 16),

  -- Two Pointers & Sliding Window (10)
  ('two-sum-sorted-arr', 'Two Sum on Sorted Array', 'Two Pointers', 'Converging Pointers', 'easy', 'Return 1-based indices of two numbers summing to target in a sorted array.', 'O(1) space', '[2,7,11,15], 9 -> [1,2]', 'Move left up if sum < target, right down if sum > target.', 'O(n)', 'O(1)', 1, 17),
  ('three-sum-zero', 'All Unique Triplets Summing to Zero', 'Two Pointers', 'Sort + Two Pointers', 'medium', 'Find all unique triplets [a,b,c] with sum zero without duplicate tuples.', '3 <= n <= 3000', '[-1,0,1,2,-1,-4] -> [[-1,-1,2],[-1,0,1]]', 'Fix i, run two pointers, skip adjacent duplicates.', 'O(n^2)', 'O(1) extra', 1, 18),
  ('container-most-water', 'Maximum Water Container Area', 'Two Pointers', 'Greedy Shrink', 'medium', 'Pick two vertical lines maximizing trapped water area.', '2 <= n <= 10^5', '[1,8,6,2,5,4,8,3,7] -> 49', 'Always move the pointer pointing to the shorter wall.', 'O(n)', 'O(1)', 1, 19),
  ('trapping-rain-water', 'Total Trapped Rain Water', 'Two Pointers', 'Prefix Max / Pointers', 'hard', 'Compute total water held between elevation bars after rain.', '1 <= n <= 2*10^4', '[0,1,0,2,1,0,1,3,2,1,2,1] -> 6', 'Track leftMax and rightMax moving the smaller boundary inward.', 'O(n)', 'O(1)', 1, 20),
  ('best-time-stock', 'Single Buy-Sell Stock Max Profit', 'Sliding Window', 'Running Min', 'easy', 'Maximize profit from one buy followed by one later sell.', '1 <= n <= 10^5', '[7,1,5,3,6,4] -> 5', 'Track minimum price seen and update best difference.', 'O(n)', 'O(1)', 1, 21),
  ('longest-unique-substr', 'Longest Substring Without Repeats', 'Sliding Window', 'Variable Window', 'medium', 'Find length of longest substring containing all unique characters.', '0 <= len <= 5*10^4', '"abcabcbb" -> 3', 'Shrink left past last seen index of duplicate char.', 'O(n)', 'O(min(n, charset))', 1, 22),
  ('longest-repeating-replace', 'Longest Substring With K Replacements', 'Sliding Window', 'Freq Window', 'medium', 'Return max substring length made uniform with at most k char replacements.', '1 <= len <= 10^5', '"AABABBA", k=1 -> 4', 'Window is valid while (len - maxFreq) <= k.', 'O(n)', 'O(1)', 1, 23),
  ('permutation-in-string', 'Check String Permutation Window', 'Sliding Window', 'Fixed Window', 'medium', 'Determine if any permutation of s1 exists as a substring in s2.', '1 <= len <= 10^4', '"ab", "eidbaooo" -> true', 'Maintain fixed-size window counts comparing matches.', 'O(n)', 'O(1)', 1, 24),
  ('min-window-substring', 'Minimum Covering Substring Window', 'Sliding Window', 'Need/Have Window', 'hard', 'Find smallest substring of s covering every character count of t.', '1 <= len <= 10^5', '"ADOBECODEBANC", "ABC" -> "BANC"', 'Expand right until satisfied, greedily shrink left.', 'O(n + m)', 'O(charset)', 1, 25),
  ('sliding-window-maximum', 'Maximum in Every K-Size Window', 'Sliding Window', 'Monotonic Deque', 'hard', 'Return the max value inside each contiguous window of size k.', '1 <= k <= n <= 10^5', '[1,3,-1,-3,5,3,6,7], k=3 -> [3,3,5,5,6,7]', 'Keep deque indices in decreasing value order.', 'O(n)', 'O(k)', 1, 26),

  -- Binary Search & Sorting (8)
  ('binary-search-classic', 'Classic Target Binary Search', 'Binary Search', 'Halving', 'easy', 'Locate target index in sorted array or return -1.', '1 <= n <= 10^4', '[-1,0,3,5,9,12], 9 -> 4', 'Use mid = lo + (hi - lo) / 2 to avoid overflow.', 'O(log n)', 'O(1)', 2, 27),
  ('search-rotated-sorted', 'Search in Rotated Sorted Array', 'Binary Search', 'Sorted Half Detection', 'medium', 'Find target in an ascending distinct array rotated at an unknown pivot.', '1 <= n <= 5000', '[4,5,6,7,0,1,2], 0 -> 4', 'At least one half around mid is strictly sorted.', 'O(log n)', 'O(1)', 2, 28),
  ('find-min-rotated', 'Minimum Element in Rotated Array', 'Binary Search', 'Boundary Search', 'medium', 'Find the minimum value in a rotated sorted distinct array.', '1 <= n <= 5000', '[3,4,5,1,2] -> 1', 'Compare nums[mid] against nums[hi].', 'O(log n)', 'O(1)', 2, 29),
  ('koko-bananas-rate', 'Minimum Eating Speed Within H Hours', 'Binary Search', 'Search on Answer', 'medium', 'Find minimum integer speed k to finish all piles within h hours.', '1 <= n <= 10^4', '[3,6,7,11], h=8 -> 4', 'Feasibility predicate is monotonic in k.', 'O(n log max)', 'O(1)', 2, 30),
  ('ship-capacity-days', 'Minimum Ship Capacity in D Days', 'Binary Search', 'Search on Answer', 'medium', 'Find minimum weight capacity to ship ordered packages within D days.', '1 <= n <= 5*10^4', '[1..10], D=5 -> 15', 'Search [max(weights), sum(weights)].', 'O(n log sum)', 'O(1)', 2, 31),
  ('sort-colors-dutch', 'Three-Way Partition (0, 1, 2)', 'Sorting', 'Dutch National Flag', 'medium', 'Sort an array containing only 0, 1, 2 in one in-place pass.', '1 <= n <= 300', '[2,0,2,1,1,0] -> [0,0,1,1,2,2]', 'Maintain low, mid, high pointers.', 'O(n)', 'O(1)', 2, 32),
  ('kth-largest-quickselect', 'Kth Largest Element Unsorted', 'Sorting', 'Quickselect / Heap', 'medium', 'Return the k-th largest value without fully sorting the array.', '1 <= k <= n <= 10^5', '[3,2,1,5,6,4], k=2 -> 5', 'Use min-heap of size k or randomized Quickselect.', 'O(n) avg', 'O(1)', 2, 33),
  ('median-two-sorted', 'Median of Two Sorted Arrays', 'Binary Search', 'Partition Search', 'hard', 'Compute combined median of two sorted arrays in logarithmic time.', '0 <= m,n <= 1000', '[1,3], [2] -> 2.0', 'Binary search partition index on the shorter array.', 'O(log min(m,n))', 'O(1)', 2, 34),

  -- Stack & Queue (7)
  ('valid-parentheses', 'Balanced Bracket Validation', 'Stack', 'Matching Stack', 'easy', 'Verify parentheses, braces, and brackets close in valid LIFO order.', '1 <= len <= 10^4', '"()[]{}" -> true', 'Push expected closing char or verify popped opener.', 'O(n)', 'O(n)', 2, 35),
  ('min-stack-o1', 'Stack With O(1) Minimum Lookup', 'Stack', 'Auxiliary Min', 'medium', 'Implement push, pop, top, and getMin all in constant time.', '3*10^4 ops', 'push(-2),push(0),getMin()->-2', 'Store (val, minSoFar) pairs on the stack.', 'O(1)', 'O(n)', 2, 36),
  ('daily-temperatures', 'Days Until Warmer Temperature', 'Stack', 'Monotonic Stack', 'medium', 'For each day compute how many days until a strictly warmer temperature.', '1 <= n <= 10^5', '[73,74,75,71,69,72,76,73] -> [1,1,4,2,1,1,0,0]', 'Keep decreasing stack of unresolved indices.', 'O(n)', 'O(n)', 2, 37),
  ('next-greater-circular', 'Next Greater Element (Circular)', 'Stack', 'Monotonic Stack', 'medium', 'Find the next strictly greater element looping around the array once.', '1 <= n <= 10^4', '[1,2,1] -> [2,-1,2]', 'Iterate i from 0 to 2n - 1 using i % n.', 'O(n)', 'O(n)', 2, 38),
  ('car-fleet-count', 'Count Arriving Car Fleets', 'Stack', 'Sort + Stack', 'medium', 'Determine how many fleets arrive at destination when faster cars cannot pass.', '1 <= n <= 10^5', 'target=12 -> 3', 'Sort by position descending and compare arrival times.', 'O(n log n)', 'O(n)', 2, 39),
  ('largest-rect-histogram', 'Largest Rectangle in Histogram', 'Stack', 'Monotonic Stack', 'hard', 'Compute maximum rectangular area formed by contiguous histogram bars.', '1 <= n <= 10^5', '[2,1,5,6,2,3] -> 10', 'Pop taller bars when a shorter bar bounds their right edge.', 'O(n)', 'O(n)', 2, 40),
  ('queue-using-two-stacks', 'FIFO Queue Using Two Stacks', 'Queue', 'Amortized Transfer', 'easy', 'Implement push, pop, peek, and empty queue operations using only stacks.', '100 ops', 'push(1),push(2),pop()->1', 'Move inStack to outStack only when outStack is empty.', 'O(1) amort', 'O(n)', 2, 41),

  -- Linked Lists (7)
  ('reverse-linked-list', 'Reverse Singly Linked List', 'Linked Lists', 'Iterative Pointers', 'easy', 'Reverse a singly linked list in-place returning the new head.', '0 <= n <= 5000', '1->2->3 -> 3->2->1', 'Save next, flip curr.next = prev, advance both.', 'O(n)', 'O(1)', 2, 42),
  ('merge-two-sorted-lists', 'Merge Two Sorted Linked Lists', 'Linked Lists', 'Dummy Head', 'easy', 'Splice two ascending linked lists into one sorted list.', '0 <= n <= 50', '1->2->4, 1->3->4 -> 1->1->2->3->4->4', 'Use a sentinel dummy node to avoid head special cases.', 'O(n+m)', 'O(1)', 2, 43),
  ('detect-list-cycle', 'Detect Cycle in Linked List', 'Linked Lists', 'Floyd Tortoise-Hare', 'easy', 'Return true if a cycle exists anywhere in the linked list.', '0 <= n <= 10^4', 'tail->node1 -> true', 'Advance slow by 1 and fast by 2; check collision.', 'O(n)', 'O(1)', 2, 44),
  ('remove-nth-from-end', 'Remove Nth Node From End', 'Linked Lists', 'Fast-Slow Gap', 'medium', 'Delete the nth node from the tail in one traversal.', '1 <= n <= len', '1->2->3->4->5, n=2 -> 1->2->3->5', 'Start fast n+1 steps ahead of slow from dummy node.', 'O(n)', 'O(1)', 2, 45),
  ('reorder-linked-list', 'Fold Linked List Alternating', 'Linked Lists', 'Mid + Reverse + Merge', 'medium', 'Reorder L0->L1->...->Ln to L0->Ln->L1->Ln-1...', '1 <= n <= 5*10^4', '1->2->3->4 -> 1->4->2->3', 'Find middle, reverse second half, interleave.', 'O(n)', 'O(1)', 2, 46),
  ('lru-cache-design', 'Design Thread-Ready LRU Cache', 'Linked Lists', 'HashMap + Doubly List', 'medium', 'Implement O(1) get and put evicting the least recently used entry.', '1 <= cap <= 3000', 'cap=2, get/put ops', 'Pair HashMap<Key, Node> with sentinel doubly linked list.', 'O(1)', 'O(cap)', 2, 47),
  ('merge-k-sorted-lists', 'Merge K Sorted Linked Lists', 'Linked Lists', 'Min-Heap K-Way', 'hard', 'Combine k sorted linked lists into a single sorted list.', '0 <= k <= 10^4', '[[1,4,5],[1,3,4],[2,6]]', 'Push non-null list heads into a min-heap.', 'O(N log k)', 'O(k)', 2, 48),

  -- Trees & BST (9)
  ('invert-binary-tree', 'Invert Binary Tree Mirror', 'Trees', 'DFS Recursion', 'easy', 'Swap left and right subtrees of every node in a binary tree.', '0 <= n <= 100', '[4,2,7] -> [4,7,2]', 'Recursively swap children post- or pre-order.', 'O(n)', 'O(h)', 2, 49),
  ('max-depth-tree', 'Maximum Binary Tree Depth', 'Trees', 'DFS / BFS', 'easy', 'Compute longest root-to-leaf node count.', '0 <= n <= 10^4', '[3,9,20,null,null,15,7] -> 3', 'Return 1 + max(depth(left), depth(right)).', 'O(n)', 'O(h)', 2, 50),
  ('diameter-binary-tree', 'Binary Tree Longest Path Diameter', 'Trees', 'Post-Order DFS', 'easy', 'Find edge count of longest path between any two nodes.', '1 <= n <= 10^4', '[1,2,3,4,5] -> 3', 'Update global max with leftHeight + rightHeight at every node.', 'O(n)', 'O(h)', 2, 51),
  ('level-order-traversal', 'Binary Tree Level Order BFS', 'Trees', 'Queue BFS', 'medium', 'Group tree node values level by level from root downward.', '0 <= n <= 2000', '[3,9,20] -> [[3],[9,20]]', 'Snapshot queue.size() per level loop.', 'O(n)', 'O(w)', 2, 52),
  ('validate-bst-bounds', 'Validate Binary Search Tree', 'Binary Search Trees', 'Min/Max Range DFS', 'medium', 'Verify every node obeys strict BST ordering across all ancestors.', '1 <= n <= 10^4', '[5,1,4,null,null,3,6] -> false', 'Pass (min, max) long bounds down recursively.', 'O(n)', 'O(h)', 2, 53),
  ('lca-bst-node', 'Lowest Common Ancestor in BST', 'Binary Search Trees', 'BST Property', 'medium', 'Find deepest node having both p and q as descendants in a BST.', '2 <= n <= 10^5', 'root=6,p=2,q=8 -> 6', 'Branch left if both < node, right if both > node.', 'O(h)', 'O(1)', 2, 54),
  ('kth-smallest-bst', 'Kth Smallest Node in BST', 'Binary Search Trees', 'Inorder Traversal', 'medium', 'Return the k-th smallest value in a Binary Search Tree.', '1 <= k <= n <= 10^4', '[3,1,4,null,2], k=1 -> 1', 'Iterative inorder stops early when count hits k.', 'O(h + k)', 'O(h)', 2, 55),
  ('build-tree-pre-in', 'Reconstruct Tree From Preorder & Inorder', 'Trees', 'Divide & Conquer', 'medium', 'Build original binary tree given unique preorder and inorder arrays.', '1 <= n <= 3000', 'pre=[3,9,20], in=[9,3,20]', 'Map inorder value -> index for O(1) root splits.', 'O(n)', 'O(n)', 2, 56),
  ('max-path-sum-tree', 'Binary Tree Maximum Path Sum', 'Trees', 'Post-Order Gain', 'hard', 'Find maximum sum along any simple path between two tree nodes.', '1 <= n <= 3*10^4', '[-10,9,20,null,null,15,7] -> 42', 'Clamp child gains at 0 when propagating upward.', 'O(n)', 'O(h)', 2, 57),

  -- Heaps (5)
  ('kth-largest-stream', 'Kth Largest in Data Stream', 'Heaps', 'Min-Heap Size K', 'easy', 'Maintain class returning k-th largest number after every stream insert.', '1 <= k <= 10^4', 'k=3, add(4)->4', 'Keep only top k items inside a min-heap.', 'O(log k)', 'O(k)', 2, 58),
  ('k-closest-points', 'K Closest Points to Origin', 'Heaps', 'Max-Heap Size K', 'medium', 'Return k points with smallest Euclidean distance to (0,0).', '1 <= k <= n <= 10^4', '[[1,3],[-2,2]], k=1 -> [[-2,2]]', 'Compare squared distances avoiding sqrt().', 'O(n log k)', 'O(k)', 2, 59),
  ('task-scheduler-cooldown', 'CPU Task Scheduler With Cooldown', 'Heaps', 'Max-Heap + Cooldown Queue', 'medium', 'Compute minimum intervals to run tasks with cooldown n between identical types.', '1 <= tasks <= 10^4', '["A","A","A","B","B","B"], n=2 -> 8', 'Pick highest remaining freq task available from heap.', 'O(n)', 'O(1)', 2, 60),
  ('merge-k-intervals-rooms', 'Minimum Meeting Rooms Required', 'Heaps', 'Sort + Min-Heap', 'medium', 'Given meeting intervals, find minimum conference rooms needed simultaneously.', '1 <= n <= 10^4', '[[0,30],[5,10],[15,20]] -> 2', 'Track earliest ending room in a min-heap.', 'O(n log n)', 'O(n)', 2, 61),
  ('median-from-stream', 'Running Median From Data Stream', 'Heaps', 'Two Heaps', 'hard', 'Support addNum and findMedian efficiently for an unbounded stream.', '5*10^4 ops', 'add(1),add(2),median()->1.5', 'Balance lower max-heap and upper min-heap sizes within 1.', 'O(log n)', 'O(n)', 2, 62),

  -- Graphs (8)
  ('number-of-islands', 'Count Connected Land Islands', 'Graphs', 'Grid DFS / BFS', 'medium', 'Count 4-directionally connected components of "1"s in a binary grid.', '1 <= m,n <= 300', '3x3 grid -> 1', 'Mark visited cells in-place or via boolean matrix.', 'O(mn)', 'O(mn)', 2, 63),
  ('clone-graph-deep', 'Deep Clone Connected Undirected Graph', 'Graphs', 'DFS + HashMap', 'medium', 'Return a deep copy of a graph given a reference node.', '0 <= n <= 100', 'adjList -> cloned adjList', 'Map original node -> cloned node before recursing neighbors.', 'O(V+E)', 'O(V)', 2, 64),
  ('rotting-oranges-bfs', 'Multi-Source Fresh Orange Decay', 'Graphs', 'Multi-Source BFS', 'medium', 'Return minutes until all fresh oranges rot or -1 if unreachable.', '1 <= m,n <= 10', '[[2,1,1],[1,1,0],[0,1,1]] -> 4', 'Enqueue all initial rotten cells at minute 0.', 'O(mn)', 'O(mn)', 2, 65),
  ('course-schedule-cycle', 'Detect Course Prerequisite Feasibility', 'Graphs', 'Topological Sort / Kahn', 'medium', 'Determine whether all courses can be finished given prerequisites.', '1 <= n <= 2000', 'n=2, [[1,0]] -> true', 'Check if Kahn indegree BFS visits all n nodes.', 'O(V+E)', 'O(V+E)', 2, 66),
  ('course-schedule-order', 'Valid Course Completion Order', 'Graphs', 'Topological Sort', 'medium', 'Return a valid ordering of courses or empty array if a cycle exists.', '1 <= n <= 2000', 'n=4 -> [0,2,1,3]', 'Append popped zero-indegree nodes to result list.', 'O(V+E)', 'O(V+E)', 2, 67),
  ('redundant-connection-uf', 'Find Redundant Cycle-Creating Edge', 'Graphs', 'Union-Find (DSU)', 'medium', 'Return the last edge that creates a cycle in an initially acyclic graph.', '3 <= n <= 1000', '[[1,2],[1,3],[2,3]] -> [2,3]', 'Use path compression + union by rank.', 'O(n * alpha)', 'O(n)', 2, 68),
  ('network-delay-dijkstra', 'Shortest Signal Broadcast Time', 'Graphs', 'Dijkstra Min-Heap', 'medium', 'Find time for a signal from source k to reach all n nodes on weighted directed edges.', '1 <= n <= 100', 'times=[[2,1,1],[2,3,1],[3,4,1]],k=2 -> 2', 'Relax edges greedily via min-heap of (dist, node).', 'O(E log V)', 'O(V+E)', 2, 69),
  ('word-ladder-shortest', 'Shortest Single-Letter Word Ladder', 'Graphs', 'BFS Shortest Path', 'hard', 'Return min transformation steps from beginWord to endWord changing 1 letter at a time.', '1 <= dict <= 5000', '"hit"->"cog" -> 5', 'Bucket words by wildcard patterns like h*t.', 'O(N * L^2)', 'O(N * L^2)', 2, 70),

  -- Recursion & Backtracking (5)
  ('subsets-power-set', 'Generate All Unique Subsets', 'Backtracking', 'Include/Exclude DFS', 'medium', 'Return the power set of distinct integers without duplicates.', '1 <= n <= 10', '[1,2,3] -> 8 subsets', 'Snapshot path at every recursion entry.', 'O(n * 2^n)', 'O(n)', 2, 71),
  ('combination-sum-reuse', 'Combinations Summing to Target (Reuse)', 'Backtracking', 'Unbounded Choice DFS', 'medium', 'Find unique combinations summing to target with unlimited reuse.', '1 <= n <= 30', '[2,3,6,7], 7 -> [[2,2,3],[7]]', 'Recurse keeping same start index when reusing.', 'O(2^T)', 'O(T)', 2, 72),
  ('permutations-distinct', 'Generate All Array Permutations', 'Backtracking', 'Swap / Used Set', 'medium', 'Return all possible orderings of distinct integers.', '1 <= n <= 6', '[1,2,3] -> 6 perms', 'Track boolean used[] array and backtrack cleanly.', 'O(n * n!)', 'O(n)', 2, 73),
  ('word-search-grid', 'Search Word Path Inside Grid', 'Backtracking', 'Grid DFS Backtrack', 'medium', 'Check whether a word exists via adjacent unvisited grid cells.', '1 <= m,n <= 6', 'board + "ABCCED" -> true', 'Temporarily mark visited cell and restore on return.', 'O(mn * 3^L)', 'O(L)', 2, 74),
  ('n-queens-placement', 'Place N Non-Attacking Queens', 'Backtracking', 'Constraint Pruning', 'hard', 'Return all valid N x N board placements with no shared row/col/diagonal.', '1 <= n <= 9', 'n=4 -> 2 boards', 'Track cols, (r-c), and (r+c) sets in O(1).', 'O(n!)', 'O(n^2)', 2, 75),

  -- Dynamic Programming (7)
  ('climbing-stairs-dp', 'Ways to Climb N Stairs', 'Dynamic Programming', '1D Fibonacci DP', 'easy', 'Count distinct ways to reach step n taking 1 or 2 steps at a time.', '1 <= n <= 45', 'n=3 -> 3', 'dp[i] = dp[i-1] + dp[i-2] with O(1) rolling vars.', 'O(n)', 'O(1)', 2, 76),
  ('house-robber-1d', 'Max Non-Adjacent Sum (Linear)', 'Dynamic Programming', '1D Take/Skip DP', 'medium', 'Maximize sum of non-adjacent positive values in an array.', '1 <= n <= 100', '[2,7,9,3,1] -> 12', 'dp[i] = max(dp[i-1], nums[i] + dp[i-2]).', 'O(n)', 'O(1)', 2, 77),
  ('coin-change-min', 'Fewest Coins to Make Amount', 'Dynamic Programming', 'Unbounded Knapsack', 'medium', 'Compute minimum coins needed for target amount or -1.', '0 <= amount <= 10^4', '[1,2,5], 11 -> 3', 'dp[a] = min(dp[a], 1 + dp[a - coin]).', 'O(amount * n)', 'O(amount)', 2, 78),
  ('longest-increasing-subseq', 'Longest Strictly Increasing Subsequence', 'Dynamic Programming', '1D DP / Patience Sort', 'medium', 'Return length of longest strictly increasing subsequence.', '1 <= n <= 2500', '[10,9,2,5,3,7,101,18] -> 4', 'Binary search tails array for O(n log n).', 'O(n log n)', 'O(n)', 2, 79),
  ('word-break-dict', 'Segment String Using Dictionary Words', 'Dynamic Programming', 'Prefix DP', 'medium', 'Determine if s can be segmented into space-separated dictionary words.', '1 <= len <= 300', '"switchready", ["switch","ready"] -> true', 'dp[i] is true if any dp[j] && s[j..i) is in dict.', 'O(n^2)', 'O(n)', 2, 80),
  ('longest-common-subseq', 'Longest Common Subsequence (LCS)', 'Dynamic Programming', '2D Grid DP', 'medium', 'Find length of longest subsequence shared by two strings.', '1 <= len <= 1000', '"abcde", "ace" -> 3', 'Match adds 1 + diagonal; mismatch takes max(up, left).', 'O(mn)', 'O(min(m,n))', 2, 81),
  ('edit-distance-ops', 'Minimum String Edit Distance', 'Dynamic Programming', '2D String DP', 'medium', 'Return minimum insert/delete/replace ops transforming word1 to word2.', '0 <= len <= 500', '"horse", "ros" -> 3', '1 + min(insert, delete, replace) when chars differ.', 'O(mn)', 'O(mn)', 2, 82)
on conflict (slug) do update set
  title = excluded.title,
  summary = excluded.summary,
  difficulty = excluded.difficulty;

-- -----------------------------------------------------------------------------
-- 4. CURATED SAMPLE KNOWLEDGE TESTS (Global, user_id IS NULL)
-- -----------------------------------------------------------------------------
insert into public.tests (id, user_id, title, description, category, technology_id, difficulty, duration_minutes, negative_marking, randomize_questions, is_published)
select
  '11111111-1111-4111-8111-111111111101'::uuid, null,
  'Java Core & Concurrency Check',
  'Test your command of HashMap internals, Strings, Streams, volatile atomicity, and Java 21 virtual threads.',
  'Java Core', t.id, 'mixed', 15, 0, true, true
from public.technologies t where t.slug = 'java'
on conflict (id) do nothing;

insert into public.tests (id, user_id, title, description, category, technology_id, difficulty, duration_minutes, negative_marking, randomize_questions, is_published)
select
  '11111111-1111-4111-8111-111111111102'::uuid, null,
  'Spring Boot, JPA & SQL Readiness',
  'Server-scored check covering @Transactional proxies, constructor DI, N+1 fixes, HAVING, composite indexes, and window functions.',
  'Backend & SQL', t.id, 'mixed', 15, 0, true, true
from public.technologies t where t.slug = 'spring-boot'
on conflict (id) do nothing;

insert into public.tests (id, user_id, title, description, category, technology_id, difficulty, duration_minutes, negative_marking, randomize_questions, is_published)
select
  '11111111-1111-4111-8111-111111111103'::uuid, null,
  'Full-Stack & Distributed Systems Sprint',
  'Cross-stack assessment across JS event loop, TypeScript, React/RTK, Kafka, Redis, Idempotency, AWS, and Kubernetes.',
  'Full Stack', null, 'mixed', 20, 0.25, true, true
on conflict (id) do nothing;

-- Attach questions to tests
insert into public.test_questions (test_id, question_id, sort_order, marks)
select '11111111-1111-4111-8111-111111111101'::uuid, q.id, row_number() over (order by q.slug), 1
from public.questions q
where q.slug in ('java-hashmap-treeify','java-volatile-atomicity','java-string-pool-eq','java-stream-lazy','java-virtual-threads-use')
on conflict do nothing;

insert into public.test_questions (test_id, question_id, sort_order, marks)
select '11111111-1111-4111-8111-111111111102'::uuid, q.id, row_number() over (order by q.slug), 1
from public.questions q
where q.slug in ('spring-transactional-self','spring-constructor-di','hibernate-nplus1-fix','sql-where-vs-having','sql-composite-index-order','sql-window-dense-rank')
on conflict do nothing;

insert into public.test_questions (test_id, question_id, sort_order, marks)
select '11111111-1111-4111-8111-111111111103'::uuid, q.id, row_number() over (order by q.slug), 1
from public.questions q
where q.slug in ('kafka-consumer-parallelism','redis-cache-aside-update','ms-idempotency-retry','js-event-loop-order','react-key-index','react-rtk-vs-rq','aws-rds-security','k8s-readiness-vs-liveness','ts-discriminated-union')
on conflict do nothing;
