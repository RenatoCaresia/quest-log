# E-mails de conta do Quest Log

Guia para quem administra o projeto. **O Renato configura as contas, o DNS e os painéis.** A ordem é validar no staging e só então repetir na produção. Um merge não publica modelos no Supabase hospedado.

## Escolha do serviço

Limites gratuitos consultados em 19/12/2026. Confira as páginas de cada plano no dia de ativar.

| Serviço | Plano gratuito | O que pesa para o Quest Log |
| --- | --- | --- |
| [Resend](https://resend.com/docs/knowledge-base/account-quotas-and-limits) | Até 100 e-mails por dia UTC e 3.000 por mês. Até 3 domínios verificados. | Permite separar os remetentes de teste e produção e limitar cada chave ao seu domínio. Tem [guia para o Supabase](https://resend.com/docs/send-with-supabase-smtp). |
| [Brevo](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan) | 300 envios por dia, sem acumular o saldo. | Mais espaço para picos. Depois da cota, até 1.000 mensagens transacionais podem ficar em fila. Um link pode vencer antes da entrega. |

**Recomendação para o primeiro grupo de pessoas — Resend.** Há poucos fluxos e dá para isolar o teste da produção no mesmo plano. Se a previsão se aproximar de 100 envios no dia, reavalie o plano ou a Brevo antes dos convites. Conte os dois ambientes juntos. O Resend conta cada destinatário e inclui recebimentos na cota. Uma confirmação, uma recuperação e uma troca completa consomem quatro envios. Reenvios também gastam cota.

**Há outro limite no [Supabase Auth](https://supabase.com/docs/guides/auth/auth-smtp).** O envio padrão é para membros da equipe do projeto, com dois e-mails por hora. Ao ativar o SMTP próprio pelo painel, o limite inicial documentado é de 30 mensagens por hora por projeto. Confira o número efetivo em **Authentication → Rate Limits** nos dois ambientes. As cotas do Supabase e do provedor valem ao mesmo tempo. Não aumente limites para contornar uma falha. Confira também o intervalo entre pedidos de uma mesma pessoa e a validade dos links no painel. Os tempos de teste em `supabase/config.jsonc` são locais.

## 1. Domínio e remetente de teste

1. Escolha um domínio que você controla. Se ainda não tem um, registre-o e identifique o serviço que administra o DNS. O endereço do app na Vercel pode continuar o mesmo. O domínio de envio precisa aceitar registros DNS seus.
2. No [Resend](https://resend.com/domains), abra **Domains → Add Domain**. Comece só pelo subdomínio de teste. Os endereços abaixo são exemplos com um domínio reservado. Troque `example.com` pelo seu domínio.
3. Escolha a região de envio, confira as condições de tratamento de dados do provedor e mantenha desativado o rastreamento de abertura e de cliques. A reescrita de links pode quebrar a autenticação. Não é preciso ativar recebimento no Resend.
4. Defina em separado uma caixa de contato que alguém leia. Verificar um remetente de saída não cria uma caixa de entrada.

| Ambiente | Subdomínio de envio | Remetente sugerido | Nome |
| --- | --- | --- | --- |
| Staging | `teste.contas.example.com` | `acesso@teste.contas.example.com` | Quest Log (teste) |
| Produção | `contas.example.com` | `acesso@contas.example.com` | Quest Log |

### Verificar o DNS

1. Abra **Records** no domínio do Resend. Para cada linha de verificação e envio, copie o tipo, o nome, o valor e a prioridade, se houver, para a zona DNS. Se o painel acrescentar o domínio automaticamente, use apenas a parte anterior a ele. Confira o nome completo resultante.
2. Publique o registro DKIM para a assinatura e os registros de envio para autorizar o remetente e tratar devoluções. O Resend pode pedir TXT e MX ou CNAME. Use exatamente o conjunto mostrado para esse subdomínio. Não copie os valores de outro ambiente.
3. Preserve os MX que recebem os e-mails atuais. Não crie dois registros SPF para o mesmo nome nem misture um CNAME com registros existentes no mesmo nome. Se houver conflito, pare e escolha um subdomínio livre.
4. Use a verificação do Resend e aguarde **Verified**. Confira a política DMARC já aplicada ao subdomínio, inclusive por herança. Se não houver política, avalie começar em monitoramento (`p=none`) com quem administra o domínio. Preserve políticas mais fortes. Confira o alinhamento do remetente no teste de entrega antes de endurecer a política.
5. Em **API Keys**, crie uma chave só de envio (**Sending access**), restrita ao subdomínio de teste. Guarde-a no gerenciador de senhas. A chave vai no campo de senha SMTP do Supabase. Nunca cole a chave nem os links recebidos em PRs, prints, chat ou código.

Referências de [verificação](https://resend.com/docs/add-a-domain), [conflitos de MX](https://resend.com/docs/knowledge-base/how-do-i-avoid-conflicting-with-my-mx-records), [DMARC](https://resend.com/docs/dashboard/domains/dmarc) e [permissões das chaves](https://resend.com/docs/dashboard/api-keys/introduction).

## 2. Configurar o staging

1. Abra **quest-log-staging** no Supabase. Guarde em local privado a configuração anterior, os três assuntos e os corpos dos modelos para poder voltar atrás. Confira que tem acesso às credenciais anteriores, se houver. Não as registre na documentação.
2. Abra a prévia deste PR na Vercel. Use a origem estável do branch, com `https://`, sem barra final, sem parâmetros nem caminho. Confirme que essa prévia usa o projeto de staging. Não use a produção como destino dos links de teste.
3. Em **Authentication → URL Configuration**, confira **Site URL** e **Redirect URLs**. Preserve as outras prévias autorizadas. Permita os três endereços completos da tabela abaixo para a origem que vai testar. Por exemplo, se a origem for `https://quest-log-git-feat-emails-da-conta-caresia-labs.vercel.app`, o primeiro retorno será `https://quest-log-git-feat-emails-da-conta-caresia-labs.vercel.app/auth/confirmar`. Se precisar de login na Vercel, abra antes a prévia no aparelho de teste. Não desligue a proteção.
4. Em **Authentication → Sign In / Providers → Email**, confira o login por e-mail, **Confirm email** e **Secure email change** (confirmação nos dois endereços). Preserve as proteções de senha. O código já pede a senha atual para a troca.
5. Em **Authentication → Notifications → Email → SMTP Settings**, ative o SMTP próprio, informe os campos abaixo e salve. Confira **Rate Limits**.
6. Em **Authentication → Email → Templates**, abra cada modelo da tabela, cole o assunto e o HTML completo do arquivo correspondente e salve. Revise a prévia. Os arquivos são usados automaticamente no Supabase local. No hospedado, é necessário colar o HTML em cada projeto.
7. Execute todo o roteiro de teste antes de seguir para produção.

| Campo SMTP | Valor |
| --- | --- |
| Sender email / Sender name | O endereço verificado e o nome do ambiente |
| Host | `smtp.resend.com` |
| Port | `465` (TLS) |
| Username | `resend` |
| Password | A chave de envio do próprio ambiente |

### Modelos e retornos

| Modelo do painel | Assunto | Corpo HTML | Caminho permitido depois da origem |
| --- | --- | --- | --- |
| Confirm signup | Confirme seu e-mail no Quest Log | [confirmacao.html](../supabase/templates/confirmacao.html) | `/auth/confirmar` |
| Reset password | Crie uma senha nova no Quest Log | [recuperacao.html](../supabase/templates/recuperacao.html) | `/auth/recuperar` |
| Change email address | Confirme a troca de e-mail no Quest Log | [troca-de-email.html](../supabase/templates/troca-de-email.html) | `/auth/trocar-email` |

O app monta o endereço de retorno com a origem do pedido e o caminho completo. Mantenha `{{ .RedirectTo }}` no início do link, sem repetir o caminho, e `{{ .TokenHash }}` no parâmetro `token_hash`. Cada modelo já inclui o tipo certo. A troca mostra o novo endereço com `{{ .NewEmail }}`. Os dois destinatários precisam usar os respectivos links. O [Supabase usa a Site URL como alternativa](https://supabase.com/docs/guides/auth/redirect-urls) se o endereço não for permitido. Confira a origem e o caminho reais na mensagem.

Os cabeçalhos, ícones e fontes ficam em `public/emails/`. Os modelos usam `{{ .SiteURL }}/emails/` para esses arquivos. Antes de ativá-los, confira se a **Site URL** aponta para a raiz do app e abra `/emails/cadastro.png` sem sessão. Se o staging exigir login, mantenha a proteção e use uma origem pública estável só para os arquivos da cópia de teste, quando estiverem publicados. Preserve os links de autenticação de cada ambiente.

Confira os três e-mails no computador e no celular, inclusive com imagens bloqueadas. Títulos, instruções, avisos e botões devem continuar legíveis. Leitores sem suporte à fonte do app usam uma fonte do sistema.

## 3. Roteiro de teste no staging

Use duas caixas de teste suas, A e B, fora da equipe do Supabase, sem conta nesse ambiente. Tenha acesso às duas e reserve um terceiro endereço para o reenvio. Não use contas de usuários do app.

| Teste | Como verificar | O que deve acontecer |
| --- | --- | --- |
| Cadastro | Crie uma conta com A. Tente entrar antes da confirmação. Depois abra o botão do e-mail. | O app pede confirmação antes do acesso. O link abre o Quest Log no ambiente certo e inicia a sessão. |
| Reenvio | Em outro cadastro de teste, aguarde o intervalo configurado, peça o reenvio e use o link mais recente. | Chega outro e-mail de confirmação e a conta é confirmada. |
| Recuperação | Saia de A. Peça a recuperação, abra o link em outra janela sem sessão e escolha uma senha nova. Saia e teste as duas senhas. | Abre a tela de senha nova. A senha antiga deixa de funcionar e a nova permite entrar. |
| Troca | Em Perfil → Minha conta, com a senha atual, peça a troca de A para B. Abra primeiro o e-mail de B e só depois o de A. | Há uma mensagem em cada caixa. O primeiro link avisa que falta o outro. Só depois do segundo o login passa de A para B. |
| Ordem inversa | Com a conta de teste em B, faça o caminho de volta. Confirme primeiro no endereço atual. | A troca também exige os dois links. |
| Link usado ou inválido | Fora da sessão, reabra o link de recuperação consumido ou use um link de teste inválido. | O aviso permite entender que o link não serve. A tentativa não permite definir outra senha. |
| Entrega | Confira no celular e no computador o remetente, assunto, botão, caixa de spam, destino e cabeçalhos de autenticação. | Texto legível sem imagens, sem variáveis literais. SPF e DKIM passam e o resultado de DMARC é compatível com a política configurada. |

Registre somente ambiente, horário, fluxo, resultado e código de erro sem identificadores pessoais. Ao terminar, exclua as contas de teste em Minha conta. A entrega a uma caixa fora da equipe é parte do aceite.

## 4. Produção

1. Só avance após validar o staging. Repita a etapa 1 no subdomínio de produção, com outra chave de envio. Atualize o aviso de privacidade com o provedor efetivamente escolhido e reveja o tratamento de dados de entrega.
2. Abra **quest-log-prod** e repita a etapa 2 com remetente, credenciais e modelos de produção. Use como **Site URL** a origem pública atual, `https://quest-log-coral.vercel.app`. Cadastre explicitamente os três retornos abaixo em **Redirect URLs**. Se o domínio público mudar, revise a lista. Não use curingas de prévia na produção.

   - `https://quest-log-coral.vercel.app/auth/confirmar`
   - `https://quest-log-coral.vercel.app/auth/recuperar`
   - `https://quest-log-coral.vercel.app/auth/trocar-email`

3. Confira a cota disponível e repita cadastro, recuperação e troca com duas caixas controladas fora da equipe. Confirme o domínio público em cada destino. Apague a conta de teste. Só então convide o primeiro grupo.
4. Observe rejeições e atrasos no painel do provedor e falhas de autenticação no Supabase. Uma entrega aceita pelo SMTP não garante que a mensagem chegou à caixa de entrada.

## Se algo falhar

- **Não chegou.** Confira spam, domínio verificado, remetente, chave do ambiente, limite por hora e cota do provedor. Olhe o status da mensagem antes de reenviar.
- **Voltou para a tela ou o ambiente errado.** Confira a origem permitida e o modelo salvo. Não encaminhe a mensagem para investigar.
- **O primeiro clique já acusa link usado.** Confira se o provedor reescreveu o endereço ou se um filtro de segurança o abriu antes. Os links atuais confirmam no acesso. Se isso se repetir, interrompa a liberação e avalie uma etapa de confirmação em tarefa separada.
- **Precisa voltar atrás.** Suspenda novos convites. Restaure os modelos anteriores enquanto o SMTP ainda estiver habilitado e depois restaure o SMTP e os limites anteriores. Se voltar ao envio padrão, a entrega ficará restrita à equipe. Avise sobre a indisponibilidade de recuperação para outras pessoas até restabelecer um provedor funcional. Se uma chave vazou, revogue-a e substitua-a.

Consulte [SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [modelos e riscos de rastreamento](https://supabase.com/docs/guides/auth/auth-email-templates) e [limites do Auth](https://supabase.com/docs/guides/auth/rate-limits). O Mailpit no CI confere os links no ambiente local. Ele não valida DNS, reputação, entrega real nem configurações dos painéis.
