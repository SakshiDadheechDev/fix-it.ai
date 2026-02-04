// Virtual file system composable for CodeRoko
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
      }
    ]
  },
  {
    id: generateId(),
    name: 'config.json',
    type: 'file',
    language: 'json',
    content: `{
  "appName": "CodeRoko Demo",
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
