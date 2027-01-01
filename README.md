# Serverless backend platform

A self-hosted backend for AWS: data on PostgreSQL or DynamoDB behind one API, sign-in, files, email,
realtime, and functions built from visual blocks. It is at an early stage and has no features yet.

The plan is in [openspec/changes/build-aws-mvp](openspec/changes/build-aws-mvp/proposal.md).

## Work on the server

The server is written in [Blood](https://github.com/anomalyco/blood). `workspace.blood` sets its version.

| To | Run |
|---|---|
| Check, lint and test | `blood check && blood lint && blood test` |
| Do the same on Linux, as CI does | `docker build --target check .` |
| Build the Lambda program | `docker build --target package --output build .` |
| Try the Lambda loop without AWS | `docker build --target runtime-check .` |

`server/aws` holds everything specific to AWS. `server/app` holds the programs. Other packages are
added with the milestone that needs them.
