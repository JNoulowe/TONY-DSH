# e2b/tony-engineer.Dockerfile
FROM e2bdev/code-interpreter:latest

RUN corepack enable && corepack prepare pnpm@latest --activate
RUN npm i -g vercel @playwright/test eas-cli
RUN npx playwright install --with-deps chromium
RUN curl -fsSL https://cli.doppler.com/install.sh | sh
RUN curl -fsSL https://github.com/supabase/cli/releases/latest/download/supabase_linux_amd64.tar.gz \
  | tar -xz -C /usr/local/bin

WORKDIR /workspace
