// @ts-ignore
chrome.action.onClicked.addListener((tab) => {
  console.log('icon clicked, injecting into tab:', tab.id);
  
  // @ts-ignore
  chrome.scripting.insertCSS({
    target: { tabId: tab.id },
    files: ['content.css']
  }).catch(err => console.error('CSS inject failed:', err));

  // @ts-ignore
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js']
  }).catch(err => console.error('JS inject failed:', err));
});

// @ts-ignore
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === 'CAPTURE_SCREENSHOT') {
    chrome.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl) => {
      sendResponse({ dataUrl });
    });
    return true;
  }
});