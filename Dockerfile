# Builds the Linux arm64 programs in the system that Lambda's `provided.al2023` runtime uses,
# so they link against the same C library.
#
#   docker build --target check .                     check, lint and test the code
#   docker build --target runtime-check .             run the Lambda loop against a local imitation
#   docker build --target package --output build .    write build/bootstrap and build/function.zip

FROM public.ecr.aws/amazonlinux/amazonlinux@sha256:9e9af0f7601231ecd771b27e649d6a6e857f3b527d269950c648cc5eaf4cfa1f AS system

FROM system AS toolchain
RUN dnf -q -y install clang20 lld20 git tar gzip zip ca-certificates && dnf clean all \
 && for tool in clang clang++ ld.lld; do [ -e /usr/bin/$tool ] || ln -s $tool-20 /usr/bin/$tool; done \
 && clang --version && ld.lld --version
# The same version as `toolchain` in workspace.blood. The checksum is from the release's SHA256SUMS.txt.
ARG BLOOD_VERSION=0.0.30
ARG BLOOD_SHA256=db755c912a1de54152ba1cb7bebcc0cf7266356416df4f29e650df3bae96a387
RUN curl -fsSL --retry 3 -o /tmp/blood.tar.gz \
      "https://github.com/anomalyco/blood/releases/download/v${BLOOD_VERSION}/blood-${BLOOD_VERSION}-linux-arm64.tar.gz" \
 && echo "${BLOOD_SHA256}  /tmp/blood.tar.gz" | sha256sum -c - \
 && mkdir -p /opt/blood && tar -xzf /tmp/blood.tar.gz -C /opt/blood --no-same-owner && rm /tmp/blood.tar.gz \
 && ln -s "$(find /opt/blood -maxdepth 2 -name blood -type f | head -1)" /usr/local/bin/blood \
 && blood --version
WORKDIR /src

FROM toolchain AS source
# Packages are fetched from the lock file alone, so that editing code does not fetch them again.
COPY workspace.blood package.lock ./
COPY server/app/package.blood server/app/
COPY server/aws/package.blood server/aws/
RUN blood pkg fetch
COPY server server

FROM source AS check
RUN blood check && blood lint && blood test

FROM source AS build
# The generic CPU setting keeps the program working on every Graviton generation.
ENV BLOOD_CPU=generic
RUN mkdir -p /out \
 && blood build serverless_backend_service_provider_saas.main --release -o /out/bootstrap \
 && blood build serverless_backend_service_provider_saas.probe.main --release -o /out/probe \
 && cd /out && zip -q -X function.zip bootstrap

# A system without build tools, like Lambda's.
FROM system AS run
COPY --from=build /out/bootstrap /out/probe /var/task/
RUN /var/task/bootstrap --version

FROM system AS runtime-check
RUN dnf -q -y install nodejs22 && dnf clean all
COPY --from=build /out/probe /var/task/
COPY tools/runtime-check.mjs /check/
RUN node /check/runtime-check.mjs /var/task/probe

FROM scratch AS package
COPY --from=run /var/task/bootstrap /var/task/probe /
COPY --from=build /out/function.zip /
