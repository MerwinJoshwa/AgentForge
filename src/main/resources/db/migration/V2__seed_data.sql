-- ============================================================
-- Seed Data — Sample Tasks for the Arena
-- ============================================================

INSERT INTO agents (name, description, agent_type, status, version)
VALUES ('Demo Agent', 'A sample API-based agent for testing', 'API', 'ACTIVE', 'v1');

INSERT INTO tasks (title, description, task_type, difficulty, input_data, expected_output) VALUES
('FizzBuzz', 'Write a program that prints numbers 1-20. For multiples of 3 print Fizz, for multiples of 5 print Buzz, for both print FizzBuzz.', 'CODING', 'EASY',
 'Write FizzBuzz for numbers 1 to 20 in Python.',
 '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz\n16\n17\nFizz\n19\nBuzz'),

('Reverse a String', 'Write a function to reverse a given string without using built-in reverse methods.', 'CODING', 'EASY',
 'Write a Python function reverse_string(s) that reverses a string without using s[::-1] or reversed().',
 'def reverse_string(s):\n    result = ""\n    for c in s:\n        result = c + result\n    return result'),

('Logical Deduction', 'Apply logical reasoning to solve a classic puzzle.', 'LOGICAL', 'MEDIUM',
 'There are 3 boxes. One has only apples, one has only oranges, one has both. All labels are wrong. You pick one fruit from the box labelled "Both" and it is an apple. What are the contents of each box?',
 'Box labelled Both = Apples only. Box labelled Apples = Mixed (both). Box labelled Oranges = Oranges only.'),

('Python MCQ — List vs Tuple', 'Test knowledge of Python data structures.', 'MCQ', 'EASY',
 'Which of the following is TRUE about Python lists vs tuples?\nA) Lists are immutable, tuples are mutable\nB) Tuples are immutable, lists are mutable\nC) Both are immutable\nD) Both are mutable',
 'B'),

('Binary Search Implementation', 'Implement binary search on a sorted array.', 'CODING', 'MEDIUM',
 'Write a Python function binary_search(arr, target) that returns the index of target in a sorted array, or -1 if not found.',
 'def binary_search(arr, target):\n    left, right = 0, len(arr) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1'),

('API Design Scenario', 'Design a REST API for a library management system.', 'SCENARIO', 'HARD',
 'Design a RESTful API for a library system. List the main endpoints, HTTP methods, request/response structure for: adding a book, borrowing a book, returning a book, and searching books.',
 'POST /books, GET /books?q=, GET /books/{id}, POST /books/{id}/borrow, POST /books/{id}/return, DELETE /books/{id}');
