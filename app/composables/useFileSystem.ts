// Virtual file system composable for FixItAI
import type { FileNode } from '../types'
import { generateId, detectLanguage } from '../types'

// Sample files with intentional bugs for testing
const sampleFiles: FileNode[] = [
  {
    id: generateId(),
    name: 'src',
    type: 'folder',
    isExpanded: true,
    children: [
      {
        id: generateId(),
        name: 'index.js',
        type: 'file',
        language: 'javascript',
        content: `// Main application entry point
function fetchUserData(userId) {
  const user = null;
  // Bug: Accessing property on null
  console.log(user.name);
  
  // Bug: No error handling for async operation
  fetch('/api/users/' + userId)
    .then(res => res.json())
    .then(data => {
      userData = data; // Bug: userData not declared
    });
  
  return user;
}

// Security issue: SQL injection vulnerability
function getUserById(id) {
  const query = "SELECT * FROM users WHERE id = " + id;
  return database.execute(query);
}

// Performance issue: Inefficient loop
function findDuplicates(arr) {
  const duplicates = [];
  for (let i = 0; i < arr.length; i++) {
    for (let j = 0; j < arr.length; j++) {
      if (i !== j && arr[i] === arr[j]) {
        duplicates.push(arr[i]);
      }
    }
  }
  return duplicates;
}

// Type safety issue: No type checking
function calculateTotal(items) {
  let total = 0;
  items.forEach(item => {
    total += item.price; // Could be undefined
  });
  return total;
}

export { fetchUserData, getUserById, findDuplicates, calculateTotal };
`
      },
      {
        id: generateId(),
        name: 'utils.js',
        type: 'file',
        language: 'javascript',
        content: `// Utility functions

// Bug: Memory leak - event listener never removed
function setupEventListeners() {
  window.addEventListener('resize', () => {
    console.log('Window resized');
  });
}

// Security: XSS vulnerability
function renderUserContent(content) {
  document.getElementById('output').innerHTML = content;
}

// Style issue: Inconsistent naming convention
function Get_user_NAME(user) {
  return user.firstName + ' ' + user.lastName;
}

// Bug: Off-by-one error
function getLastItems(arr, count) {
  return arr.slice(arr.length - count - 1);
}

// Performance: Unnecessary re-renders potential
function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export { setupEventListeners, renderUserContent, Get_user_NAME, getLastItems, deepClone };
`
      },
      {
        id: generateId(),
        name: 'api.ts',
        type: 'file',
        language: 'typescript',
        content: `// API client with issues

interface User {
  id: number;
  name: string;
  email: string;
}

// Type safety: any type usage
async function fetchData(url: string): Promise<any> {
  const response = await fetch(url);
  return response.json();
}

// Bug: Promise not properly handled
function loadUsers(): User[] {
  let users: User[] = [];
  fetchData('/api/users').then(data => {
    users = data; // This won't work as expected
  });
  return users; // Returns empty array
}

// Security: Sensitive data in logs
function authenticateUser(username: string, password: string) {
  console.log(\`Authenticating user: \${username} with password: \${password}\`);
  return fetch('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  });
}

// Performance: N+1 query pattern
async function getUsersWithPosts(userIds: number[]) {
  const users = [];
  for (const id of userIds) {
    const user = await fetchData(\`/api/users/\${id}\`);
    const posts = await fetchData(\`/api/users/\${id}/posts\`);
    users.push({ ...user, posts });
  }
  return users;
}

export { fetchData, loadUsers, authenticateUser, getUsersWithPosts };
`
      },
      {
        id: generateId(),
        name: 'Main.java',
        type: 'file',
        language: 'java',
        content: `// Java application with common issues
import java.util.*;
import java.sql.*;

public class Main {
    private static Connection connection;
    
    // Bug: Resource leak - connection never closed
    public static void initDatabase() {
        try {
            connection = DriverManager.getConnection("jdbc:mysql://localhost/db");
        } catch (SQLException e) {
            // Bug: Empty catch block swallows exception
        }
    }
    
    // Security: SQL injection vulnerability
    public static User getUserById(String userId) {
        try {
            Statement stmt = connection.createStatement();
            String query = "SELECT * FROM users WHERE id = '" + userId + "'";
            ResultSet rs = stmt.executeQuery(query);
            // Bug: ResultSet and Statement not closed
            return parseUser(rs);
        } catch (SQLException e) {
            return null; // Bug: Returning null instead of handling error
        }
    }
    
    // Bug: Potential NullPointerException
    public static String getUserName(User user) {
        return user.getName().toUpperCase();
    }
    
    // Performance: String concatenation in loop
    public static String buildReport(List<String> items) {
        String result = "";
        for (String item : items) {
            result += item + "\\n"; // Should use StringBuilder
        }
        return result;
    }
    
    // Bug: Comparing strings with ==
    public static boolean checkStatus(String status) {
        return status == "active";
    }
    
    // Security: Hardcoded credentials
    public static void authenticate() {
        String password = "admin123";
        String apiKey = "sk-secret-key-12345";
    }
    
    // Bug: Integer overflow not handled
    public static int multiply(int a, int b) {
        return a * b;
    }
    
    private static User parseUser(ResultSet rs) {
        return null;
    }
}

class User {
    private String name;
    public String getName() { return name; }
}
`
      },
      {
        id: generateId(),
        name: 'app.c',
        type: 'file',
        language: 'c',
        content: `// C application with common issues
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// Bug: Buffer overflow vulnerability
void copy_input(char* dest) {
    char buffer[10];
    gets(buffer);  // Never use gets() - no bounds checking
    strcpy(dest, buffer);
}

// Security: Format string vulnerability
void log_message(char* user_input) {
    printf(user_input);  // Should be printf("%s", user_input)
}

// Bug: Memory leak - allocated memory never freed
int* create_array(int size) {
    int* arr = (int*)malloc(size * sizeof(int));
    // Missing: free(arr) when done
    return arr;
}

// Bug: Use after free
void use_after_free() {
    char* ptr = (char*)malloc(100);
    free(ptr);
    strcpy(ptr, "data");  // Bug: Writing to freed memory
}

// Bug: Null pointer dereference
void process_data(int* data) {
    *data = 42;  // No null check before dereferencing
}

// Security: Integer overflow leading to buffer overflow
void allocate_buffer(int count) {
    int size = count * sizeof(int);  // Can overflow
    int* buffer = (int*)malloc(size);
}

// Bug: Off-by-one error
void copy_string(char* dest, const char* src, int len) {
    for (int i = 0; i <= len; i++) {  // Should be i < len
        dest[i] = src[i];
    }
}

// Bug: Uninitialized variable
int sum_array(int* arr, int size) {
    int sum;  // Bug: Not initialized to 0
    for (int i = 0; i < size; i++) {
        sum += arr[i];
    }
    return sum;
}

// Bug: Double free
void double_free_bug() {
    char* ptr = (char*)malloc(50);
    free(ptr);
    free(ptr);  // Bug: Double free
}

int main() {
    char dest[20];
    copy_input(dest);
    return 0;
}
`
      },
      {
        id: generateId(),
        name: 'server.cpp',
        type: 'file',
        language: 'cpp',
        content: `// C++ server with common issues
#include <iostream>
#include <vector>
#include <string>
#include <memory>

class Database {
public:
    // Bug: Rule of three violation - missing copy constructor and assignment operator
    Database() {
        data = new char[1024];
    }
    
    ~Database() {
        delete[] data;
    }
    
    // Security: SQL injection
    std::string query(const std::string& userId) {
        return "SELECT * FROM users WHERE id = " + userId;
    }
    
private:
    char* data;
};

class UserService {
public:
    // Bug: Returning reference to local variable
    std::string& getUserName(int id) {
        std::string name = "User" + std::to_string(id);
        return name;  // Bug: Reference to local variable
    }
    
    // Bug: Iterator invalidation
    void removeInactiveUsers(std::vector<int>& users) {
        for (auto it = users.begin(); it != users.end(); ++it) {
            if (*it < 0) {
                users.erase(it);  // Bug: Iterator invalidated after erase
            }
        }
    }
    
    // Memory leak: Raw pointer without proper cleanup
    void processUsers() {
        int* buffer = new int[100];
        // ... processing ...
        // Bug: Missing delete[] buffer
    }
    
    // Bug: Slicing problem
    void handleUser(Database db) {  // Should be reference or pointer
        // Object slicing occurs here
    }
};

// Performance: Passing large object by value
void processData(std::vector<std::string> data) {  // Should be const reference
    for (const auto& item : data) {
        std::cout << item << std::endl;
    }
}

// Bug: Virtual destructor missing in base class
class Base {
public:
    ~Base() {}  // Should be virtual
    virtual void process() = 0;
};

class Derived : public Base {
public:
    Derived() {
        resource = new int[100];
    }
    ~Derived() {
        delete[] resource;
    }
    void process() override {}
private:
    int* resource;
};

// Security: Using deprecated unsafe functions
void copyData(char* dest, const char* src) {
    strcpy(dest, src);  // Should use strncpy or std::string
}

// Bug: Exception safety issue
void unsafeOperation() {
    int* ptr1 = new int(1);
    int* ptr2 = new int(2);  // If this throws, ptr1 leaks
    delete ptr1;
    delete ptr2;
}

int main() {
    Base* obj = new Derived();
    delete obj;  // Bug: Undefined behavior - non-virtual destructor
    return 0;
}
`
      }
    ]
  },
  {
    id: generateId(),
    name: 'config.json',
    type: 'file',
    language: 'json',
    content: `{
  "appName": "FixItAI Demo",
  "version": "1.0.0",
  "apiEndpoint": "https://api.example.com",
  "debugMode": true,
  "secretKey": "super-secret-key-12345"
}
`
  }
]

// Global state for file system (shared across components)
const files = ref<FileNode[]>(sampleFiles)
const activeFileId = ref<string | null>(null)
const expandedFolders = ref<Set<string>>(new Set(['src']))

export function useFileSystem() {
  // Get active file
  const activeFile = computed(() => {
    if (!activeFileId.value) return null
    return findFileById(files.value, activeFileId.value)
  })

  // Find file by ID recursively
  function findFileById(nodes: FileNode[], id: string): FileNode | null {
    for (const node of nodes) {
      if (node.id === id) return node
      if (node.children) {
        const found = findFileById(node.children, id)
        if (found) return found
      }
    }
    return null
  }

  // Find file by path
  function findFileByPath(path: string): FileNode | null {
    const parts = path.split('/').filter(Boolean)
    let current: FileNode[] = files.value
    let node: FileNode | null = null

    for (const part of parts) {
      node = current.find(n => n.name === part) || null
      if (!node) return null
      if (node.children) current = node.children
    }

    return node
  }

  // Get file path
  function getFilePath(id: string, nodes: FileNode[] = files.value, path: string = ''): string | null {
    for (const node of nodes) {
      const currentPath = path ? `${path}/${node.name}` : node.name
      if (node.id === id) return currentPath
      if (node.children) {
        const found = getFilePath(id, node.children, currentPath)
        if (found) return found
      }
    }
    return null
  }

  // Set active file
  function setActiveFile(id: string | null) {
    activeFileId.value = id
  }

  // Toggle folder expansion
  function toggleFolder(id: string) {
    if (expandedFolders.value.has(id)) {
      expandedFolders.value.delete(id)
    } else {
      expandedFolders.value.add(id)
    }
    // Trigger reactivity
    expandedFolders.value = new Set(expandedFolders.value)
  }

  // Check if folder is expanded
  function isFolderExpanded(id: string): boolean {
    return expandedFolders.value.has(id)
  }

  // Create new file
  function createFile(name: string, parentId: string | null = null, content: string = ''): FileNode {
    const newFile: FileNode = {
      id: generateId(),
      name,
      type: 'file',
      content,
      language: detectLanguage(name)
    }

    if (parentId) {
      const parent = findFileById(files.value, parentId)
      if (parent && parent.type === 'folder') {
        if (!parent.children) parent.children = []
        parent.children.push(newFile)
      }
    } else {
      files.value.push(newFile)
    }

    return newFile
  }

  // Create new folder
  function createFolder(name: string, parentId: string | null = null): FileNode {
    const newFolder: FileNode = {
      id: generateId(),
      name,
      type: 'folder',
      children: [],
      isExpanded: false
    }

    if (parentId) {
      const parent = findFileById(files.value, parentId)
      if (parent && parent.type === 'folder') {
        if (!parent.children) parent.children = []
        parent.children.push(newFolder)
      }
    } else {
      files.value.push(newFolder)
    }

    return newFolder
  }

  // Update file content
  function updateFileContent(id: string, content: string) {
    const file = findFileById(files.value, id)
    if (file && file.type === 'file') {
      file.content = content
    }
  }

  // Delete file or folder
  function deleteNode(id: string) {
    function removeFromArray(nodes: FileNode[]): boolean {
      const index = nodes.findIndex(n => n.id === id)
      if (index !== -1) {
        nodes.splice(index, 1)
        return true
      }
      for (const node of nodes) {
        if (node.children && removeFromArray(node.children)) {
          return true
        }
      }
      return false
    }

    removeFromArray(files.value)
    if (activeFileId.value === id) {
      activeFileId.value = null
    }
  }

  // Rename file or folder
  function renameNode(id: string, newName: string) {
    const node = findFileById(files.value, id)
    if (node) {
      node.name = newName
      if (node.type === 'file') {
        node.language = detectLanguage(newName)
      }
    }
  }

  // Get all files (flattened)
  function getAllFiles(): { path: string; content: string; language: string }[] {
    const result: { path: string; content: string; language: string }[] = []

    function traverse(nodes: FileNode[], path: string = '') {
      for (const node of nodes) {
        const currentPath = path ? `${path}/${node.name}` : node.name
        if (node.type === 'file') {
          result.push({
            path: currentPath,
            content: node.content || '',
            language: node.language || 'plaintext'
          })
        } else if (node.children) {
          traverse(node.children, currentPath)
        }
      }
    }

    traverse(files.value)
    return result
  }

  // Update file by path
  function updateFileByPath(path: string, content: string): boolean {
    const file = findFileByPath(path)
    if (file && file.type === 'file') {
      file.content = content
      return true
    }
    return false
  }

  // Clear all files
  function clearAllFiles() {
    files.value = []
    activeFileId.value = null
    expandedFolders.value = new Set()
  }

  // Import files from external source (e.g., GitHub repo)
  function importFiles(importedFiles: Array<{ path: string; content: string; language: string }>) {
    // Clear existing files
    clearAllFiles()

    // Build folder structure from file paths
    for (const file of importedFiles) {
      const parts = file.path.split('/').filter(Boolean)
      const fileName = parts.pop()!
      
      // Create folder structure
      let currentChildren = files.value
      let currentPath = ''
      
      for (const folderName of parts) {
        currentPath = currentPath ? `${currentPath}/${folderName}` : folderName
        let folder = currentChildren.find(n => n.name === folderName && n.type === 'folder')
        
        if (!folder) {
          folder = {
            id: generateId(),
            name: folderName,
            type: 'folder',
            children: [],
            isExpanded: true
          }
          currentChildren.push(folder)
          expandedFolders.value.add(folder.id)
        }
        
        currentChildren = folder.children!
      }
      
      // Create file in the correct folder
      const newFile: FileNode = {
        id: generateId(),
        name: fileName,
        type: 'file',
        content: file.content,
        language: file.language
      }
      currentChildren.push(newFile)
    }

    // Trigger reactivity
    files.value = [...files.value]
    expandedFolders.value = new Set(expandedFolders.value)
  }

  return {
    files: readonly(files),
    activeFile,
    activeFileId: readonly(activeFileId),
    expandedFolders: readonly(expandedFolders),
    setActiveFile,
    toggleFolder,
    isFolderExpanded,
    createFile,
    createFolder,
    updateFileContent,
    deleteNode,
    renameNode,
    findFileById,
    findFileByPath,
    getFilePath,
    getAllFiles,
    updateFileByPath,
    clearAllFiles,
    importFiles
  }
}
