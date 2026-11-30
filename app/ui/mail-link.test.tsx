import { renderToString } from 'react-dom/server';

import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it } from 'vitest';

import { splitEmail } from '@/app/lib/site';

import { MailLink } from './mail-link';

describe('MailLink', () => {
  it('splits a real company email into local and domain parts and rejects placeholders', () => {
    expect(splitEmail('gerencia@redoctorapp.com')).toEqual({
      local: 'gerencia',
      domain: 'redoctorapp.com',
    });
    expect(splitEmail('[correo@pendiente.com]')).toBeNull();
    expect(splitEmail('no-email')).toBeNull();
  });

  it('emits neither mailto: nor an @ address in server HTML, then hydrates into a real mailto link', async () => {
    const ssrHtml = renderToString(
      <MailLink local="gerencia" domain="redoctorapp.com" className="link" />,
    );
    expect(ssrHtml).not.toContain('mailto:');
    expect(ssrHtml).not.toContain('@');
    expect(ssrHtml).toContain('gerencia');
    expect(ssrHtml).toContain('redoctorapp.com');

    const { container } = render(
      <MailLink local="gerencia" domain="redoctorapp.com" className="link" />,
    );
    const link = screen.getByRole('link', {
      name: 'gerencia@redoctorapp.com',
    });
    expect(link).toHaveAttribute('href', 'mailto:gerencia@redoctorapp.com');
    expect(link).toHaveClass('link');
    expect(await axe(container)).toHaveNoViolations();
  });
});
