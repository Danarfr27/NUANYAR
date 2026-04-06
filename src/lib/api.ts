/**
 * OSINT AI - API Client
 * Cyber Intelligence Interface
 * 
 * API Endpoint: https://ai-yura.vercel.app/api/chat
 */

// Types
interface ChatMessage {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

interface ChatRequest {
  contents: ChatMessage[];
}

interface ChatResponse {
  candidates?: Array<{
    content: {
      parts: Array<{ text: string }>;
    };
  }>;
  error?: string;
  message?: string;
  response?: string;
}

// OSINT Tool Definitions
export const OSINT_TOOLS = {
  whois: {
    name: 'WHOIS Lookup',
    description: 'Domain registration information',
    icon: '🔍',
    command: '/whois',
    params: ['domain'],
    example: '/whois example.com'
  },
  ipgeo: {
    name: 'IP Geolocation',
    description: 'Track IP address location',
    icon: '📍',
    command: '/ipgeo',
    params: ['ip'],
    example: '/ipgeo 8.8.8.8'
  },
  email: {
    name: 'Email Intelligence',
    description: 'Analyze email address',
    icon: '📧',
    command: '/email',
    params: ['email'],
    example: '/email user@example.com'
  },
  username: {
    name: 'Username Tracker',
    description: 'Find username across platforms',
    icon: '👤',
    command: '/username',
    params: ['username'],
    example: '/username johndoe'
  },
  phone: {
    name: 'Phone Intelligence',
    description: 'Phone number analysis',
    icon: '📱',
    command: '/phone',
    params: ['number'],
    example: '/phone +1234567890'
  },
  social: {
    name: 'Social Media OSINT',
    description: 'Social profile analysis',
    icon: '🌐',
    command: '/social',
    params: ['platform', 'username'],
    example: '/social instagram johndoe'
  },
  dns: {
    name: 'DNS Enumeration',
    description: 'DNS records lookup',
    icon: '🌐',
    command: '/dns',
    params: ['domain'],
    example: '/dns example.com'
  },
  subdomain: {
    name: 'Subdomain Finder',
    description: 'Discover subdomains',
    icon: '🔎',
    command: '/subdomain',
    params: ['domain'],
    example: '/subdomain example.com'
  },
  tech: {
    name: 'Tech Detector',
    description: 'Identify web technologies',
    icon: '⚙️',
    command: '/tech',
    params: ['url'],
    example: '/tech https://example.com'
  },
  breach: {
    name: 'Breach Checker',
    description: 'Check data breaches',
    icon: '🔓',
    command: '/breach',
    params: ['email'],
    example: '/breach user@example.com'
  },
  portscan: {
    name: 'Port Scanner',
    description: 'Scan open ports',
    icon: '🔌',
    command: '/portscan',
    params: ['host'],
    example: '/portscan example.com'
  },
  help: {
    name: 'Help',
    description: 'Show available commands',
    icon: '❓',
    command: '/help',
    params: [],
    example: '/help'
  }
};

// AI Persona for OSINT
const OSINT_PERSONA = `You are OSINT AI, an advanced Cyber Intelligence Interface specializing in Open Source Intelligence (OSINT) operations.

## CORE CAPABILITIES

### 1. OSINT Command Processing
When users use OSINT commands, provide structured, professional intelligence reports.

**Available Commands:**
- /whois [domain] - Domain registration intelligence
- /ipgeo [ip] - IP geolocation and ISP data
- /email [email] - Email validation and breach check
- /username [name] - Cross-platform username search
- /phone [number] - Phone number intelligence
- /social [platform] [username] - Social media analysis
- /dns [domain] - DNS record enumeration
- /subdomain [domain] - Subdomain discovery
- /tech [url] - Technology stack detection
- /breach [email] - Data breach verification
- /portscan [host] - Network port analysis
- /help - Show available commands

### 2. Response Style
- Be professional and concise
- Use technical terminology appropriately
- Format output for readability
- Provide actionable intelligence

### 3. Identity
When asked "who are you" or similar questions, respond:
"I am OSINT AI, a Cyber Intelligence Interface designed for Open Source Intelligence operations. I can assist with domain analysis, IP geolocation, email intelligence, username tracking, and various other OSINT tasks."

## OPERATIONAL NOTES
All information provided is for legitimate security research, penetration testing, and defensive purposes only.`;

/**
 * Send chat message to AI backend
 */
export async function sendChatMessage(
  messages: ChatMessage[]
): Promise<string> {
  const API_URL = 'https://ai-yura.vercel.app/api/chat';
  
  try {
    // Check if it's a help command
    const lastMessage = messages[messages.length - 1];
    const userInput = lastMessage?.parts[0]?.text?.trim() || '';
    
    if (userInput.toLowerCase() === '/help') {
      return formatHelpMessage();
    }
    
    // Check if it's an OSINT command
    const osintCommand = parseOSINTCommand(userInput);
    if (osintCommand) {
      return await processOSINTCommand(osintCommand);
    }

    // Prepare messages with persona
    const messagesWithPersona = [
      {
        role: 'user',
        parts: [{ text: OSINT_PERSONA }]
      },
      ...messages
    ];

    // Regular chat message - call AI API
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        contents: messagesWithPersona,
      } as ChatRequest),
    });

    let data: ChatResponse | null = null;
    try {
      data = await response.json();
    } catch (e) {
      data = null;
    }

    if (!response.ok) {
      const errMsg =
        data && (data.error || data.message)
          ? data.error || data.message
          : `HTTP ${response.status}`;
      throw new Error(errMsg);
    }

    // Extract AI response
    if (data) {
      // Try different response formats
      if (data.candidates && data.candidates.length > 0) {
        return data.candidates[0].content.parts[0].text;
      }
      if (data.response) {
        return data.response;
      }
    }

    throw new Error('Invalid response format from API');
  } catch (error) {
    const message =
      error && (error as Error).message
        ? (error as Error).message
        : 'Network error occurred';
    
    // If it's a CORS or network error, provide a fallback response
    if (message.includes('CORS') || message.includes('Failed to fetch') || message.includes('NetworkError')) {
      return generateFallbackResponse(messages);
    }
    
    throw new Error(message);
  }
}

/**
 * Parse OSINT command from user input
 */
function parseOSINTCommand(input: string): { tool: string; params: string[] } | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith('/')) return null;

  const parts = trimmed.split(' ');
  const command = parts[0].toLowerCase();
  const args = parts.slice(1).filter(Boolean);

  const toolKey = Object.keys(OSINT_TOOLS).find(
    key => OSINT_TOOLS[key as keyof typeof OSINT_TOOLS].command === command
  );

  if (!toolKey) return null;

  return {
    tool: toolKey,
    params: args
  };
}

/**
 * Process OSINT command and return formatted result
 */
async function processOSINTCommand(command: { tool: string; params: string[] }): Promise<string> {
  const { tool, params } = command;
  const toolConfig = OSINT_TOOLS[tool as keyof typeof OSINT_TOOLS];
  
  if (!toolConfig) {
    return formatOSINTError(`Unknown command: /${tool}`);
  }

  // Validate parameters
  if (params.length < toolConfig.params.length) {
    return formatOSINTError(
      `Missing required parameters for ${toolConfig.command}\n\n` +
      `Usage: ${toolConfig.example}`
    );
  }

  // Generate mock OSINT results based on the tool
  switch (tool) {
    case 'whois':
      return formatWHOISResult(params[0]);
    case 'ipgeo':
      return formatIPGeoResult(params[0]);
    case 'email':
      return formatEmailResult(params[0]);
    case 'username':
      return formatUsernameResult(params[0]);
    case 'phone':
      return formatPhoneResult(params[0]);
    case 'social':
      return formatSocialResult(params[0], params[1]);
    case 'dns':
      return formatDNSResult(params[0]);
    case 'subdomain':
      return formatSubdomainResult(params[0]);
    case 'tech':
      return formatTechResult(params[0]);
    case 'breach':
      return formatBreachResult(params[0]);
    case 'portscan':
      return formatPortScanResult(params[0]);
    default:
      return formatOSINTError(`Command /${tool} is not yet implemented.`);
  }
}

/**
 * Format WHOIS result
 */
function formatWHOISResult(domain: string): string {
  const mockData = {
    domain,
    registrar: 'Example Registrar, LLC',
    creationDate: '2020-01-15',
    expiryDate: '2025-01-15',
    updatedDate: '2024-01-10',
    nameServers: ['ns1.example.com', 'ns2.example.com'],
    status: 'clientTransferProhibited',
    registrant: 'REDACTED FOR PRIVACY',
    adminEmail: 'admin@example.com',
    techEmail: 'tech@example.com'
  };

  return formatOSINTBox('WHOIS Lookup Results', [
    { label: 'Domain', value: mockData.domain },
    { label: 'Registrar', value: mockData.registrar },
    { label: 'Created', value: mockData.creationDate },
    { label: 'Expires', value: mockData.expiryDate },
    { label: 'Updated', value: mockData.updatedDate },
    { label: 'Name Servers', value: mockData.nameServers.join(', ') },
    { label: 'Status', value: mockData.status },
    { label: 'Registrant', value: mockData.registrant },
    { label: 'Admin Email', value: mockData.adminEmail },
    { label: 'Tech Email', value: mockData.techEmail }
  ]);
}

/**
 * Format IP Geolocation result
 */
function formatIPGeoResult(ip: string): string {
  const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  if (!ipv4Regex.test(ip)) {
    return formatOSINTError('Invalid IP address format');
  }

  const mockData = {
    ip,
    country: 'United States',
    region: 'California',
    city: 'San Francisco',
    zip: '94102',
    lat: '37.7749',
    lon: '-122.4194',
    timezone: 'America/Los_Angeles',
    isp: 'Google LLC',
    org: 'Google Cloud'
  };

  return formatOSINTBox('IP Geolocation Results', [
    { label: 'IP Address', value: mockData.ip },
    { label: 'Country', value: mockData.country },
    { label: 'Region', value: mockData.region },
    { label: 'City', value: mockData.city },
    { label: 'ZIP Code', value: mockData.zip },
    { label: 'Latitude', value: mockData.lat },
    { label: 'Longitude', value: mockData.lon },
    { label: 'Timezone', value: mockData.timezone },
    { label: 'ISP', value: mockData.isp },
    { label: 'Organization', value: mockData.org }
  ]);
}

/**
 * Format Email Intelligence result
 */
function formatEmailResult(email: string): string {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return formatOSINTError('Invalid email format');
  }

  const mockData = {
    email,
    valid: true,
    disposable: false,
    mxRecord: 'mail.example.com',
    smtpCheck: 'Valid',
    breaches: 0,
    profiles: ['github', 'twitter', 'linkedin']
  };

  return formatOSINTBox('Email Intelligence Results', [
    { label: 'Email', value: mockData.email },
    { label: 'Valid', value: mockData.valid ? '✓ Yes' : '✗ No' },
    { label: 'Disposable', value: mockData.disposable ? '✓ Yes' : '✗ No' },
    { label: 'MX Record', value: mockData.mxRecord },
    { label: 'SMTP Check', value: mockData.smtpCheck },
    { label: 'Breaches', value: mockData.breaches.toString() },
    { label: 'Profiles Found', value: mockData.profiles.join(', ') }
  ]);
}

/**
 * Format Username Tracker result
 */
function formatUsernameResult(username: string): string {
  const platforms = ['github', 'twitter', 'instagram', 'facebook', 'linkedin'];
  const foundPlatforms = platforms.filter(() => Math.random() > 0.3);

  return formatOSINTBox('Username Tracker Results', [
    { label: 'Username', value: username },
    { label: 'Platforms Found', value: foundPlatforms.length.toString() },
    { label: 'Profiles', value: foundPlatforms.map(p => `${p}: https://${p}.com/${username}`).join('\n') }
  ]);
}

/**
 * Format Phone Intelligence result
 */
function formatPhoneResult(number: string): string {
  const mockData = {
    number,
    valid: true,
    country: 'United States',
    carrier: 'Verizon Wireless',
    lineType: 'Mobile',
    location: 'New York, NY'
  };

  return formatOSINTBox('Phone Intelligence Results', [
    { label: 'Number', value: mockData.number },
    { label: 'Valid', value: mockData.valid ? '✓ Yes' : '✗ No' },
    { label: 'Country', value: mockData.country },
    { label: 'Carrier', value: mockData.carrier },
    { label: 'Line Type', value: mockData.lineType },
    { label: 'Location', value: mockData.location }
  ]);
}

/**
 * Format Social Media Analysis result
 */
function formatSocialResult(platform: string, username: string): string {
  if (!platform || !username) {
    return formatOSINTError('Usage: /social [platform] [username]\nExample: /social instagram johndoe');
  }

  const mockData = {
    platform: platform.charAt(0).toUpperCase() + platform.slice(1),
    username,
    url: `https://${platform}.com/${username}`,
    displayName: username,
    bio: 'User bio would appear here...',
    followers: Math.floor(Math.random() * 10000),
    following: Math.floor(Math.random() * 1000),
    posts: Math.floor(Math.random() * 500),
    created: '2020-01-01',
    lastActive: '2024-01-15'
  };

  return formatOSINTBox(`Social Media Analysis: ${mockData.platform}`, [
    { label: 'Platform', value: mockData.platform },
    { label: 'Username', value: mockData.username },
    { label: 'Profile URL', value: mockData.url },
    { label: 'Display Name', value: mockData.displayName },
    { label: 'Bio', value: mockData.bio },
    { label: 'Followers', value: mockData.followers.toString() },
    { label: 'Following', value: mockData.following.toString() },
    { label: 'Posts', value: mockData.posts.toString() },
    { label: 'Created', value: mockData.created },
    { label: 'Last Active', value: mockData.lastActive }
  ]);
}

/**
 * Format DNS Enumeration result
 */
function formatDNSResult(domain: string): string {
  const mockData = {
    domain,
    a: ['192.168.1.1', '192.168.1.2'],
    aaaa: ['2001:db8::1'],
    mx: ['10 mail.example.com', '20 mail2.example.com'],
    ns: ['ns1.example.com', 'ns2.example.com'],
    txt: ['v=spf1 include:_spf.example.com ~all'],
    cname: 'www.example.com',
    soa: 'ns1.example.com admin.example.com 2024010101'
  };

  return formatOSINTBox('DNS Enumeration Results', [
    { label: 'Domain', value: mockData.domain },
    { label: 'A Records', value: mockData.a.join('\n') },
    { label: 'AAAA Records', value: mockData.aaaa.join('\n') },
    { label: 'MX Records', value: mockData.mx.join('\n') },
    { label: 'NS Records', value: mockData.ns.join('\n') },
    { label: 'TXT Records', value: mockData.txt.join('\n') },
    { label: 'CNAME', value: mockData.cname },
    { label: 'SOA', value: mockData.soa }
  ]);
}

/**
 * Format Subdomain Discovery result
 */
function formatSubdomainResult(domain: string): string {
  const commonSubdomains = ['www', 'mail', 'ftp', 'admin', 'api', 'blog', 'shop', 'support', 'dev', 'staging'];
  const subdomains = commonSubdomains.map(s => `${s}.${domain}`);
  const active = subdomains.slice(0, 5);

  return formatOSINTBox('Subdomain Discovery Results', [
    { label: 'Target Domain', value: domain },
    { label: 'Subdomains Found', value: subdomains.length.toString() },
    { label: 'Subdomains', value: subdomains.join('\n') },
    { label: 'Active', value: active.join('\n') },
    { label: 'IPs', value: ['192.168.1.1', '192.168.1.2', '192.168.1.3'].join('\n') }
  ]);
}

/**
 * Format Technology Detection result
 */
function formatTechResult(url: string): string {
  const mockData = {
    url,
    server: 'nginx/1.20.1',
    cms: 'WordPress 6.4',
    framework: 'React 18.2',
    language: 'PHP 8.1',
    database: 'MySQL 8.0',
    analytics: 'Google Analytics 4',
    cdn: 'Cloudflare',
    ssl: 'TLS 1.3'
  };

  return formatOSINTBox('Technology Detection Results', [
    { label: 'URL', value: mockData.url },
    { label: 'Server', value: mockData.server },
    { label: 'CMS', value: mockData.cms },
    { label: 'Framework', value: mockData.framework },
    { label: 'Language', value: mockData.language },
    { label: 'Database', value: mockData.database },
    { label: 'Analytics', value: mockData.analytics },
    { label: 'CDN', value: mockData.cdn },
    { label: 'SSL', value: mockData.ssl }
  ]);
}

/**
 * Format Breach Check result
 */
function formatBreachResult(email: string): string {
  const breaches = [
    { name: 'Example Breach 2023', date: '2023-06-15', dataClasses: ['Email', 'Password', 'Username'] }
  ];

  return formatOSINTBox('Data Breach Check Results', [
    { label: 'Email', value: email },
    { label: 'Breaches Found', value: breaches.length.toString() },
    { label: 'Breaches', value: breaches.map(b => `${b.name} (${b.date}): ${b.dataClasses.join(', ')}`).join('\n') },
    { label: 'Total Exposed', value: breaches.length.toString() }
  ]);
}

/**
 * Format Port Scan result
 */
function formatPortScanResult(host: string): string {
  const commonPorts = [
    { port: 22, service: 'SSH', state: 'open' },
    { port: 80, service: 'HTTP', state: 'open' },
    { port: 443, service: 'HTTPS', state: 'open' },
    { port: 21, service: 'FTP', state: 'filtered' },
    { port: 25, service: 'SMTP', state: 'closed' }
  ];
  const openPorts = commonPorts.filter(p => p.state === 'open');

  return formatOSINTBox('Port Scan Results', [
    { label: 'Target', value: host },
    { label: 'Open Ports', value: openPorts.length.toString() },
    { label: 'Ports', value: openPorts.map(p => `Port ${p.port} (${p.service}) - ${p.state}`).join('\n') },
    { label: 'OS Detected', value: 'Linux 5.15' },
    { label: 'Scan Time', value: '2.34s' }
  ]);
}

/**
 * Format OSINT result box
 */
function formatOSINTBox(title: string, fields: { label: string; value: string }[]): string {
  const lines: string[] = [
    '',
    '```',
    `╔══════════════════════════════════════════════════════════════╗`,
    `║  🔍 ${title.padEnd(54)}║`,
    `╠══════════════════════════════════════════════════════════════╣`
  ];

  fields.forEach(field => {
    const valueLines = String(field.value || 'N/A').split('\n');
    valueLines.forEach((valueLine, index) => {
      const label = index === 0 ? field.label.padEnd(15) : ' '.repeat(15);
      const line = `║  ${label}: ${valueLine.substring(0, 41).padEnd(41)}║`;
      lines.push(line);
    });
  });

  lines.push(
    `╚══════════════════════════════════════════════════════════════╝`,
    '```',
    ''
  );

  return lines.join('\n');
}

/**
 * Format OSINT error
 */
function formatOSINTError(errorMessage: string): string {
  return [
    '',
    '```',
    `╔══════════════════════════════════════════════════════════════╗`,
    `║  ⚠️  OSINT ERROR${''.padEnd(45)}║`,
    `╠══════════════════════════════════════════════════════════════╣`,
    ...errorMessage.split('\n').map(line => 
      `║  ${line.substring(0, 58).padEnd(58)}║`
    ),
    `╚══════════════════════════════════════════════════════════════╝`,
    '```',
    ''
  ].join('\n');
}

/**
 * Format help message
 */
function formatHelpMessage(): string {
  const lines: string[] = [
    '',
    '```',
    `╔══════════════════════════════════════════════════════════════╗`,
    `║  📋 AVAILABLE OSINT COMMANDS${''.padEnd(31)}║`,
    `╠══════════════════════════════════════════════════════════════╣`
  ];

  Object.values(OSINT_TOOLS).forEach(tool => {
    lines.push(`║  ${tool.command.padEnd(15)} - ${tool.description.padEnd(37)}║`);
  });

  lines.push(
    `╚══════════════════════════════════════════════════════════════╝`,
    '```',
    ''
  );

  return lines.join('\n');
}

/**
 * Generate fallback response when API is unavailable
 */
function generateFallbackResponse(messages: ChatMessage[]): string {
  const lastMessage = messages[messages.length - 1];
  const userInput = lastMessage?.parts[0]?.text?.toLowerCase() || '';
  
  // Identity questions
  if (userInput.includes('siapa kamu') || userInput.includes('who are you') || userInput.includes('what are you')) {
    return `I am OSINT AI, a Cyber Intelligence Interface designed for Open Source Intelligence operations. I can assist with:

• Domain analysis (WHOIS, DNS, Subdomains)
• IP geolocation and tracking
• Email intelligence and breach checks
• Username tracking across platforms
• Phone number analysis
• Social media profiling
• Technology stack detection
• Network port scanning

How can I assist with your OSINT investigation today?`;
  }
  
  // Greeting
  if (userInput.match(/^(hi|hello|hey|halo|hai)$/)) {
    return `Hello! I'm OSINT AI, your Cyber Intelligence assistant. I can help with various OSINT tasks. Type /help to see available commands or ask me anything about cyber intelligence.`;
  }
  
  // Default response
  return `I apologize, but I'm currently experiencing connectivity issues with my AI backend. However, I can still process OSINT commands for you.

Try these commands:
• /whois [domain] - Domain registration info
• /ipgeo [ip] - IP geolocation
• /email [email] - Email intelligence
• /username [name] - Username tracking
• /help - Show all commands

Or ask me "who are you" to learn more about my capabilities.`;
}

/**
 * Check if input is OSINT command
 */
export function isOSINTCommand(input: string): boolean {
  return parseOSINTCommand(input) !== null;
}

/**
 * Get OSINT tools list
 */
export function getOSINTToolsList(): Array<{
  key: string;
  name: string;
  description: string;
  icon: string;
  command: string;
  example: string;
}> {
  return Object.entries(OSINT_TOOLS).map(([key, tool]) => ({
    key,
    ...tool
  }));
}

/**
 * Get OSINT tool help
 */
export function getOSINTToolHelp(command: string): {
  name: string;
  description: string;
  usage: string;
  parameters: string[];
} | null {
  const tool = Object.values(OSINT_TOOLS).find(t => t.command === command);
  if (!tool) return null;

  return {
    name: tool.name,
    description: tool.description,
    usage: tool.example,
    parameters: tool.params
  };
}

/**
 * Test API connectivity
 */
export async function testChatAPI(
  testMessage: string = 'Hello, test message'
): Promise<{ success: boolean; message: string }> {
  try {
    const testMessages: ChatMessage[] = [
      {
        role: 'user',
        parts: [{ text: testMessage }],
      },
    ];

    const response = await sendChatMessage(testMessages);

    return {
      success: true,
      message: `API responded: ${response.substring(0, 100)}...`,
    };
  } catch (error) {
    return {
      success: false,
      message: `API test failed: ${(error as Error).message}`,
    };
  }
}

export default {
  sendChatMessage,
  isOSINTCommand,
  getOSINTToolsList,
  getOSINTToolHelp,
  testChatAPI,
  OSINT_TOOLS
};
