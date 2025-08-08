<p align="center">
   <img src="brevity.png" alt="Brevity Logo">
</p>

# Brevity Firefox Extension

A Firefox extension that uses AI to summarize the content of any webpage using Open Router's API with multiple model options.

## Features

- 📝 Summarize any webpage content with a single click
- 🔍 **NEW: Context menu text summarization** - Right-click selected text to summarize just that portion
- 🤖 Multiple AI model options (Qwen 3, Claude, GPT-4o, Gemini, etc.)
- ⚡ Fast and efficient content extraction
- 🔐 Secure API key storage with GitHub-ready configuration
- 🛡️ **Enhanced security** - XSS-protected markdown rendering for safe display
- 🎯 Smart content detection (focuses on main content areas)
- 📱 Clean, responsive user interface
- ✨ **Markdown formatting** - Summaries are beautifully formatted with headers, lists, and styling
- 📚 **Summary history** - Save and retrieve previous summaries with local storage
- 🔗 **Pop-out window** - Open the extension in its own dedicated window for better workflow

## Installation

### Method 1: Developer Mode (Recommended)
1. Download or clone this repository to your local machine
2. Open Firefox and navigate to `about:debugging`
3. Click "This Firefox" in the sidebar
4. Click "Load Temporary Add-on..."
5. Navigate to the extension folder and select the `manifest.json` file
6. The extension will be installed temporarily

### Method 2: Create XPI Package
1. Navigate to the extension directory
2. Select all files and create a ZIP archive
3. Rename the `.zip` file to `.xpi`
4. Drag and drop the `.xpi` file into Firefox to install

## Setup

### 1. Get Open Router API Key
1. Visit [Open Router](https://openrouter.ai)
2. Create an account or sign in
3. Go to [API Keys](https://openrouter.ai/keys)
4. Create a new API key
5. Add credits to your account

### 2. Configure the Extension
1. Click the extension icon in your Firefox toolbar
2. Click "Settings" or the gear icon
3. Enter your Open Router API key
4. Choose your preferred AI model
5. Click "Save Settings"
6. Optionally, click "Test Connection" to verify your setup

## Usage

### Basic Summarization
1. **Navigate to any webpage** you want to summarize
2. **Click the extension icon** in your toolbar
3. **Click "Summarize Page"** button
4. **Wait for the AI** to process the content
5. **Read the summary** displayed in the popup with beautiful markdown formatting

### 🔍 Context Menu Text Summarization
A powerful new way to summarize specific portions of text:

1. **Select text** on any webpage by highlighting it with your mouse
2. **Right-click** on the selected text
3. **Choose "Summarize selected text"** from the context menu
4. **Wait for processing** - a loading dialog will appear on the page
5. **View the summary** in an elegant overlay dialog that appears directly on the webpage

**Benefits:**
- ✨ Summarize specific paragraphs, sections, or quotes without processing the entire page
- 🎯 More focused and relevant summaries for targeted content
- ⚡ Faster processing since only selected text is analyzed
- 🔒 Secure rendering - all output is XSS-protected and safe to display

### New Features

#### 📋 Summary History
- **All summaries are automatically saved** to history by default
- Click the **History button** (📋) in the popup header to view previously saved summaries
- Access up to 20 saved summaries by default (configurable in settings, 1-100)
- Click any history item to view the full summary again
- Use **"Clear All"** to remove all saved summaries
- Duplicate URLs are automatically replaced with the latest summary

#### 🔗 Pop-out Window
- Click the **Pop-out button** (🔗) in the popup header to open the extension in its own window
- Perfect for keeping summaries visible while browsing other tabs
- The pop-out window maintains all functionality including history and settings access

#### ✨ Markdown Formatting
- Summaries now include proper formatting with headers, lists, bold text, and code blocks
- The AI automatically structures summaries with markdown for better readability
- Formatted elements include:
  - **Bold text** for emphasis
  - *Italic text* for secondary emphasis
  - `Code snippets` for technical content
  - Bulleted and numbered lists
  - Headers for section organization
  - Blockquotes for important information

## Supported Models

- **Qwen 3 30B** (Default) - Fast and cost-effective
- **Claude 3.5 Sonnet** - Excellent reasoning and analysis
- **GPT-4o** - High-quality summaries with good context understanding
- **GPT-4o Mini** - Faster and more economical version of GPT-4o
- **Llama 3.2 90B** - Open-source alternative
- **Gemini Pro 1.5** - Google's advanced model
- **Mistral Large** - European AI model
- **Command R+** - Cohere's conversational AI

## Files Structure

```
brevity/
├── README.md             # This file
├── LICENSE               # MIT License
├── manifest.json         # Extension configuration
├── .gitignore           # Git ignore rules
├── brevity.png          # Extension logo
├── css/                 # Stylesheets
│   ├── popup.css        # Popup styling
│   └── options.css      # Settings page styling
├── js/                  # JavaScript files
│   ├── background.js    # Background script for API calls
│   ├── content.js       # Content script for page content extraction
│   ├── popup.js         # Popup functionality
│   └── options.js       # Settings functionality
├── html/                # HTML pages
│   ├── popup.html       # Extension popup interface
│   ├── options.html     # Settings page
│   └── standalone.html  # Pop-out window page
└── icons/               # Extension icons
    ├── icon-16.png
    ├── icon-32.png
    ├── icon-48.png
    └── icon-128.png
```

## How It Works

1. **Content Extraction**: The content script (`content.js`) extracts text from the active webpage, prioritizing main content areas
2. **API Communication**: The background script (`background.js`) sends the content to Open Router's API
3. **AI Processing**: The selected AI model processes the content and generates a concise summary
4. **Display**: The summary is displayed in the extension popup

## Privacy & Security

- **🔐 Secure API Key Storage**: API keys are stored locally using Firefox's secure storage API
- **🛡️ XSS Protection**: All markdown rendering is sanitized to prevent malicious script execution
- **🔒 Safe Text Display**: User-generated content is properly escaped before display
- **📡 Encrypted Communication**: All communications with Open Router are encrypted (HTTPS)
- **🎯 Minimal Permissions**: The extension only accesses the current tab when you click summarize
- **🚫 No Permanent Storage**: Content is processed in real-time and not stored permanently

**Note**: Contributors and users must obtain their own Open Router API keys - none are included in this repository.

## Troubleshooting

### Common Issues

1. **"API key not configured"**
   - Go to extension settings and add your Open Router API key

2. **"Could not extract content from the page"**
   - Some pages may have restricted content access
   - Try refreshing the page and try again

3. **"API Error"**
   - Check your API key is valid
   - Ensure you have credits in your Open Router account
   - Try a different model

### Content Extraction Issues
- The extension works best on articles, blog posts, and text-heavy pages
- Some dynamic content may not be captured
- Pages with heavy JavaScript loading may need to be fully loaded first

## Development

### Debugging
1. Open Firefox Developer Tools (F12)
2. Go to the Console tab to see any error messages
3. Use `about:debugging` to inspect the extension

### Modifying the Extension
1. Edit the relevant files
2. Reload the extension in `about:debugging`
3. Test your changes

## Cost Considerations

- Costs depend on the chosen model and content length
- Content is limited to 8000 characters to manage costs
- GPT-4o Mini and Qwen models are more economical options
- Monitor your usage on the Open Router dashboard

## Contributing

Feel free to submit issues, feature requests, or pull requests to improve this extension.

## License

This project is open source and available under the MIT License.
