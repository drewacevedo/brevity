// Content script to extract page content

function extractPageContent() {
  // Remove script and style elements
  const scripts = document.querySelectorAll('script, style, nav, header, footer, aside');
  const clonedDoc = document.cloneNode(true);
  
  scripts.forEach(script => {
    const clonedScript = clonedDoc.querySelector(script.tagName.toLowerCase());
    if (clonedScript) {
      clonedScript.remove();
    }
  });

  // Get main content areas
  let content = '';
  
  // Try to find main content area
  const mainSelectors = [
    'main',
    'article',
    '[role="main"]',
    '.main-content',
    '.content',
    '#main',
    '#content'
  ];
  
  let mainElement = null;
  for (const selector of mainSelectors) {
    mainElement = document.querySelector(selector);
    if (mainElement) break;
  }
  
  if (mainElement) {
    content = mainElement.innerText;
  } else {
    // Fallback to body content
    content = document.body.innerText;
  }
  
  // Clean up the content
  content = content
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .replace(/\n+/g, '\n') // Replace multiple newlines with single newline
    .trim();
  
  // Limit content length to avoid API limits
  if (content.length > 8000) {
    content = content.substring(0, 8000) + '...';
  }
  
  return content;
}

// Safe markdown renderer that prevents XSS
function renderMarkdownSafely(text) {
  // First escape HTML characters to prevent XSS
  const escapeHtml = (str) => {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  };
  
  // Escape the entire text first
  let html = escapeHtml(text);
  
  // Then apply markdown formatting to the escaped text
  html = html
    // Headers
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    // Bold
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.*?)__/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/_(.*?)_/g, '<em>$1</em>')
    // Code blocks - keep these simple and safe
    .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Lists
    .replace(/^\* (.*)$/gim, '<li>$1</li>')
    .replace(/^\- (.*)$/gim, '<li>$1</li>')
    .replace(/^(\d+)\. (.*)$/gim, '<li>$2</li>')
    // Blockquotes
    .replace(/^&gt; (.*)$/gim, '<blockquote>$1</blockquote>')
    // Line breaks
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');
  
  // Wrap in paragraph tags and handle lists
  html = '<p>' + html + '</p>';
  
  // Fix list handling
  html = html.replace(/(<li>.*?<\/li>)/g, (match) => {
    return '<ul>' + match + '</ul>';
  });
  
  // Clean up empty paragraphs
  html = html.replace(/<p><\/p>/g, '');
  html = html.replace(/<p>\s*<\/p>/g, '');
  
  return html;
}

// Create and show summary dialog
function showSummaryDialog(options) {
  // Remove existing dialog and overlay if present
  const existingDialog = document.getElementById('brevity-summary-dialog');
  const existingOverlay = document.getElementById('brevity-summary-overlay');
  if (existingDialog) {
    existingDialog.remove();
  }
  if (existingOverlay) {
    existingOverlay.remove();
  }
  
  // Create dialog container - larger for context menu summarization
  const dialog = document.createElement('div');
  dialog.id = 'brevity-summary-dialog';
  dialog.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 95%;
    max-width: 800px;
    max-height: 90%;
    background: white;
    border: 2px solid #007bff;
    border-radius: 8px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
    z-index: 10000;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
    overflow: hidden;
  `;
  
  // Create header
  const header = document.createElement('div');
  header.style.cssText = `
    background: #007bff;
    color: white;
    padding: 15px 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  `;
  
  const title = document.createElement('h3');
  title.textContent = 'Brevity - Text Summary';
  title.style.cssText = 'margin: 0; font-size: 18px;';
  
  const closeBtn = document.createElement('button');
  closeBtn.textContent = '×';
  closeBtn.style.cssText = `
    background: none;
    border: none;
    color: white;
    font-size: 24px;
    cursor: pointer;
    padding: 0;
    width: 30px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
  `;
  closeBtn.onclick = () => closeDialog();
  
  header.appendChild(title);
  header.appendChild(closeBtn);
  
  // Create content area - larger for context menu summarization
  const content = document.createElement('div');
  content.style.cssText = `
    padding: 20px;
    max-height: 600px;
    overflow-y: auto;
    line-height: 1.6;
  `;
  
  if (options.loading) {
    content.innerHTML = `
      <div style="text-align: center; padding: 40px;">
        <div style="border: 4px solid #f3f3f3; border-top: 4px solid #007bff; border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite; margin: 0 auto 20px;"></div>
        <p>Summarizing selected text...</p>
      </div>
      <style>
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      </style>
    `;
  } else if (options.error) {
    content.innerHTML = `
      <div style="color: #dc3545; padding: 20px; background: #f8d7da; border-radius: 4px;">
        <strong>Error:</strong> ${renderMarkdownSafely(options.error)}
      </div>
    `;
  } else if (options.summary) {
    content.innerHTML = `
      <div style="margin-bottom: 20px;">
        ${renderMarkdownSafely(options.summary)}
      </div>
    `;
  }
  
  dialog.appendChild(header);
  dialog.appendChild(content);
  
  // Create overlay
  const overlay = document.createElement('div');
  overlay.id = 'brevity-summary-overlay';
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    z-index: 9999;
  `;
  overlay.onclick = () => closeDialog();
  
  // Function to close dialog and remove overlay
  function closeDialog() {
    const dialogEl = document.getElementById('brevity-summary-dialog');
    const overlayEl = document.getElementById('brevity-summary-overlay');
    if (dialogEl) dialogEl.remove();
    if (overlayEl) overlayEl.remove();
  }
  
  document.body.appendChild(overlay);
  document.body.appendChild(dialog);
  
  // If this is a successful summary (not loading or error), save to history
  if (options.summary && options.originalText) {
    saveToHistory(options.summary, options.originalText);
  }
}

// Function to save summary to history
async function saveToHistory(summary, originalText) {
  try {
    // Get max history items setting
    const settings = await browser.storage.sync.get(['maxHistoryItems']);
    const maxItems = settings.maxHistoryItems || 20;
    
    const result = await browser.storage.local.get(['summaryHistory']);
    let history = result.summaryHistory || [];
    
    const summaryItem = {
      id: Date.now(),
      url: window.location.href,
      title: document.title,
      summary: summary,
      originalText: originalText,
      date: new Date().toISOString(),
      source: 'context-menu'
    };
    
    // Check if this URL already exists in history (to avoid duplicates)
    history = history.filter(item => !(item.url === window.location.href && item.source === 'context-menu'));
    
    // Add to beginning of array
    history.unshift(summaryItem);
    
    // Limit to configured max items
    if (history.length > maxItems) {
      history = history.slice(0, maxItems);
    }
    
    await browser.storage.local.set({ summaryHistory: history });
    
  } catch (error) {
    console.error('Error saving context menu summary to history:', error);
  }
}

// Listen for messages from background script and popup
browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractContent') {
    const content = extractPageContent();
    sendResponse({ content: content });
  } else if (request.action === 'showSummaryDialog') {
    showSummaryDialog(request);
    sendResponse({ success: true });
  }
});
