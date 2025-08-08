document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('settingsForm');
    const apiKeyInput = document.getElementById('apiKey');
    const modelSelect = document.getElementById('model');
    const maxHistoryItemsInput = document.getElementById('maxHistoryItems');
    const customPromptInput = document.getElementById('customPrompt');
    const testBtn = document.getElementById('testBtn');
    const status = document.getElementById('status');
    const statusMessage = document.getElementById('statusMessage');

    // Load saved settings
    loadSettings();

    // Event listeners
    form.addEventListener('submit', saveSettings);
    testBtn.addEventListener('click', testConnection);

    async function loadSettings() {
        try {
            const settings = await browser.storage.sync.get(['apiKey', 'model', 'maxHistoryItems', 'customPrompt']);
            
            if (settings.apiKey) {
                apiKeyInput.value = settings.apiKey;
            }
            
            if (settings.model) {
                modelSelect.value = settings.model;
            }
            
            if (settings.maxHistoryItems) {
                maxHistoryItemsInput.value = settings.maxHistoryItems;
            }
            
            if (settings.customPrompt) {
                customPromptInput.value = settings.customPrompt;
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }

    async function saveSettings(e) {
        e.preventDefault();
        
        try {
            const apiKey = apiKeyInput.value.trim();
            const model = modelSelect.value;
            const maxHistoryItems = parseInt(maxHistoryItemsInput.value) || 20;
            const customPrompt = customPromptInput.value.trim();
            
            if (!apiKey) {
                showStatus('Please enter your API key', 'error');
                return;
            }
            
            if (maxHistoryItems < 1 || maxHistoryItems > 100) {
                showStatus('Maximum history items must be between 1 and 100', 'error');
                return;
            }
            
            // Save to storage
            await browser.storage.sync.set({
                apiKey: apiKey,
                model: model,
                maxHistoryItems: maxHistoryItems,
                customPrompt: customPrompt
            });
            
            showStatus('Settings saved successfully!', 'success');
        } catch (error) {
            console.error('Error saving settings:', error);
            showStatus('Error saving settings. Please try again.', 'error');
        }
    }

    async function testConnection() {
        const apiKey = apiKeyInput.value.trim();
        const model = modelSelect.value;
        
        if (!apiKey) {
            showStatus('Please enter your API key first', 'error');
            return;
        }
        
        testBtn.disabled = true;
        testBtn.textContent = 'Testing...';
        showStatus('Testing connection to Open Router...', 'info');
        
        try {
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
                            role: 'user',
                            content: 'Hello, this is a test message.'
                        }
                    ],
                    max_tokens: 50
                })
            });

            if (response.ok) {
                const data = await response.json();
                showStatus('Connection successful! API key is valid.', 'success');
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error?.message || 'API request failed');
            }
        } catch (error) {
            console.error('Test connection error:', error);
            showStatus(`Connection failed: ${error.message}`, 'error');
        } finally {
            testBtn.disabled = false;
            testBtn.textContent = 'Test Connection';
        }
    }

    function showStatus(message, type) {
        statusMessage.textContent = message;
        status.className = `status ${type}`;
        status.classList.remove('hidden');
        
        // Auto-hide success messages after 3 seconds
        if (type === 'success') {
            setTimeout(() => {
                status.classList.add('hidden');
            }, 3000);
        }
    }
});
