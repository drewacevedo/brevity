// Background script for Brevity extension

// Create context menu on startup
browser.runtime.onInstalled.addListener(() => {
  createContextMenu();
});

browser.runtime.onStartup.addListener(() => {
  createContextMenu();
});

function createContextMenu() {
  browser.contextMenus.removeAll(() => {
    browser.contextMenus.create({
      id: "summarize-selection",
      title: "Summarize selected text",
      contexts: ["selection"]
    });
  });
}

// Handle context menu clicks
browser.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "summarize-selection" && info.selectionText) {
    handleContextMenuSummarize(info.selectionText, tab);
  }
});

async function handleContextMenuSummarize(selectedText, tab) {
  try {
    // Get settings from storage
    const settings = await browser.storage.sync.get(['apiKey', 'model', 'customPrompt']);
    
    if (!settings.apiKey) {
      browser.tabs.sendMessage(tab.id, {
        action: 'showSummaryDialog',
        error: 'API key not configured. Please set your Open Router API key in the extension options.'
      });
      return;
    }

    // Notify content script to show loading dialog
    browser.tabs.sendMessage(tab.id, {
      action: 'showSummaryDialog',
      loading: true
    });

    const model = settings.model || 'qwen/qwen3-30b-a3b-instruct-2507';
    const customPrompt = settings.customPrompt || '';
    
    // Call Open Router API with selected text
    const summary = await callOpenRouterAPI(selectedText, settings.apiKey, model, customPrompt);
    
    // Send summary to content script for display
    browser.tabs.sendMessage(tab.id, {
      action: 'showSummaryDialog',
      summary: summary,
      originalText: selectedText
    });

  } catch (error) {
    console.error('Error summarizing selected text:', error);
    browser.tabs.sendMessage(tab.id, {
      action: 'showSummaryDialog',
      error: error.message
    });
  }
}

// Handle messages from popup and content scripts
browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'summarizeContent') {
    handleSummarizeContent(request.content, sendResponse);
    return true; // Will respond asynchronously
  } else if (request.action === 'getActiveTab') {
    handleGetActiveTab(sendResponse);
    return true; // Will respond asynchronously
  } else if (request.action === 'summarizeSelection') {
    handleSummarizeContent(request.content, sendResponse);
    return true; // Will respond asynchronously
  }
});

async function handleGetActiveTab(sendResponse) {
  try {
    // Get all windows and find the most recently focused one (excluding popup windows)
    const windows = await browser.windows.getAll({ 
      populate: true,
      windowTypes: ['normal'] 
    });
    
    if (windows.length === 0) {
      sendResponse({
        success: false,
        error: 'No browser windows found.'
      });
      return;
    }
    
    // Sort windows by lastFocused time to get the most recent
    windows.sort((a, b) => (b.lastFocused || 0) - (a.lastFocused || 0));
    
    let activeTab = null;
    
    // First, try to find an active tab in any window
    for (const window of windows) {
      const activeTabs = window.tabs.filter(tab => tab.active);
      if (activeTabs.length > 0) {
        activeTab = activeTabs[0];
        break;
      }
    }
    
    // If no active tab found, get the first tab from the most recent window
    if (!activeTab && windows[0].tabs.length > 0) {
      activeTab = windows[0].tabs[0];
    }
    
    if (!activeTab) {
      sendResponse({
        success: false,
        error: 'No accessible tabs found.'
      });
      return;
    }
    
    // Try to extract content from the page
    try {
      const response = await browser.tabs.sendMessage(activeTab.id, { 
        action: 'extractContent' 
      });
      
      sendResponse({
        success: true,
        tab: {
          id: activeTab.id,
          url: activeTab.url,
          title: activeTab.title
        },
        content: response?.content || null
      });
    } catch (contentError) {
      sendResponse({
        success: false,
        error: 'Could not extract content from the active tab. Make sure the page is fully loaded and try again.'
      });
    }
  } catch (error) {
    sendResponse({
      success: false,
      error: error.message
    });
  }
}

async function handleSummarizeContent(content, sendResponse) {
  try {
    // Get settings from storage
    const settings = await browser.storage.sync.get(['apiKey', 'model', 'customPrompt']);
    
    if (!settings.apiKey) {
      sendResponse({ 
        error: 'API key not configured. Please set your Open Router API key in the extension options.' 
      });
      return;
    }

    const model = settings.model || 'qwen/qwen3-30b-a3b-instruct-2507';
    const customPrompt = settings.customPrompt || '';
    
    // Call Open Router API
    const summary = await callOpenRouterAPI(content, settings.apiKey, model, customPrompt);
    
    sendResponse({ summary: summary });
  } catch (error) {
    console.error('Error summarizing content:', error);
    sendResponse({ error: error.message });
  }
}

async function callOpenRouterAPI(content, apiKey, model, customPrompt) {
  // Use custom prompt if provided, otherwise use default
  const defaultSystemPrompt = 'You are a helpful assistant that creates concise, informative summaries of web content. Focus on the main points and key information while maintaining readability. Ignore all advertisements, sidebar content, headers and footers. Only focus on the main content of the webpage. Format your response using Markdown syntax including headers, lists, bold text, and other formatting as appropriate to make the summary well-structured and easy to read.';
  
  const defaultUserPrompt = `Please summarize the following web content using Markdown formatting. Use headers, bullet points, bold text, and other Markdown elements to structure the summary clearly:\n\n${content}`;
  
  const userPrompt = customPrompt 
    ? `${customPrompt}\n\nContent to summarize:\n\n${content}`
    : defaultUserPrompt;
  
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://firefox-extension',
      'X-Title': 'Brevity Extension'
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: 'system',
          content: defaultSystemPrompt
        },
        {
          role: 'user',
          content: userPrompt
        }
      ],
      max_tokens: 1000,
      temperature: 0.3
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`API Error: ${errorData.error?.message || 'Unknown error'}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}
