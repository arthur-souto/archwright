import { TestBed } from '@angular/core/testing';
import { formatMessage } from './messages.model';
import { Messages } from './messages.service';

describe('formatMessage', () => {
  it('troca cada marcador pelo parâmetro', () => {
    expect(formatMessage('Boot {boot} exige Java {min}', { boot: '4.2', min: 17 })).toBe(
      'Boot 4.2 exige Java 17',
    );
  });

  it('mantém o marcador quando falta o parâmetro ou ele não é um valor simples', () => {
    expect(formatMessage('Olá {nome}', {})).toBe('Olá {nome}');
    expect(formatMessage('Olá {nome}', { nome: { a: 1 } })).toBe('Olá {nome}');
  });
});

describe('Messages', () => {
  it('traduz violações e avisos do motor com os parâmetros', () => {
    const messages = TestBed.inject(Messages);

    expect(messages.violation('INCOMPATIBLE_JAVA_VERSION', { boot: '4.2.1', min: '17' })).toBe(
      'O Spring Boot 4.2.1 exige Java 17 ou superior.',
    );
    expect(messages.warning('LEGACY_BOOT_LINE', { line: '3.4' })).toBe(
      'Spring Boot 3.4 está fora do suporte gratuito.',
    );
  });

  it('um código desconhecido aparece como o próprio código', () => {
    const messages = TestBed.inject(Messages);

    expect(messages.violation('CODIGO_NOVO')).toBe('CODIGO_NOVO');
    expect(messages.warning('AVISO_NOVO')).toBe('AVISO_NOVO');
    expect(messages.has('violation.CODIGO_NOVO')).toBe(false);
  });

  it('não traz as mensagens de pasta de destino, que só existem no desktop', () => {
    expect(TestBed.inject(Messages).has('violation.TARGET_EXISTS')).toBe(false);
  });

  it('aplica as substituições do site e não cita recursos que só existem no desktop', () => {
    const messages = TestBed.inject(Messages);

    expect(messages.text('project.bannerText.prompt')).toBe('Ex.: minha-api');
    expect(messages.text('versions.boot.help')).not.toContain('Maven Central');
    expect(messages.text('project.artifactId.help')).not.toContain('pasta');
    expect(messages.has('versions.origin.REMOTE')).toBe(false);
    expect(messages.has('versions.origin.CACHE')).toBe(false);
  });
});
