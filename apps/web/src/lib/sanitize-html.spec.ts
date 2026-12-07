import { getSafeRedirectPath, sanitizeRichHtml } from './sanitize-html';

describe('sanitizeRichHtml', () => {
  it('9. strips script tags, iframes, SVGs, event handlers, and unsafe URLs', () => {
    const dirty = `
      <h2>Safe Heading</h2>
      <p onclick="alert('xss')" style="color:red">Intro paragraph</p>
      <script>alert('pwned')</script>
      <iframe src="https://evil.example/embed"></iframe>
      <svg onload="alert(1)"><circle /></svg>
      <img src="x" onerror="alert(2)" />
      <img src="javascript:alert(3)" alt="bad-img" />
      <a href="javascript:alert(4)">Malicious Link</a>
      <a href="data:text/html,<script>alert(5)</script>">Data Link</a>
    `;

    const clean = sanitizeRichHtml(dirty);

    expect(clean).toContain('<h2>Safe Heading</h2>');
    expect(clean).toContain('<p>Intro paragraph</p>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('alert(');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('<svg');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('onload');
    expect(clean).not.toContain('style=');
    expect(clean).not.toContain('javascript:');
    expect(clean).not.toContain('data:text/html');
  });

  it('preserves legitimate formatting, lists, images, and hardens external links', () => {
    const dirty = `
      <h3>Key Takeaways</h3>
      <ul><li><strong>Point 1:</strong> Unit economics</li></ul>
      <blockquote>Founder discipline matters.</blockquote>
      <a href="https://sofe.education/playbooks">Read Playbook</a>
      <img src="https://images.unsplash.com/photo-1557804506-669a67965ba0" alt="Founders" />
    `;

    const clean = sanitizeRichHtml(dirty);

    expect(clean).toContain('<h3>Key Takeaways</h3>');
    expect(clean).toContain('<ul><li><strong>Point 1:</strong> Unit economics</li></ul>');
    expect(clean).toContain('<blockquote>Founder discipline matters.</blockquote>');
    expect(clean).toContain('href="https://sofe.education/playbooks"');
    expect(clean).toContain('target="_blank"');
    expect(clean).toContain('rel="noopener noreferrer"');
    expect(clean).toContain('src="https://images.unsplash.com/photo-1557804506-669a67965ba0"');
    expect(clean).toContain('alt="Founders"');
  });
});

describe('getSafeRedirectPath', () => {
  it('allows relative internal paths and blocks open redirects or auth routes', () => {
    expect(getSafeRedirectPath('/dashboard?tab=1')).toBe('/dashboard?tab=1');
    expect(getSafeRedirectPath('/learn/course-1/lesson-1')).toBe('/learn/course-1/lesson-1');
    expect(getSafeRedirectPath('https://evil.com')).toBe('/dashboard');
    expect(getSafeRedirectPath('//evil.com')).toBe('/dashboard');
    expect(getSafeRedirectPath('/\\evil.com')).toBe('/dashboard');
    expect(getSafeRedirectPath('/login')).toBe('/dashboard');
    expect(getSafeRedirectPath('/verify')).toBe('/dashboard');
    expect(getSafeRedirectPath(null)).toBe('/dashboard');
  });
});
