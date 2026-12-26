# Examples for @pingpong-js/cli

Each script in this folder shows one feature of the [PingPong command line tool](../README.md). They use two public services for practicing, [LeMock](https://www.lemock.dev) for reading data and [httpbin](https://httpbin.org) for sending it, so you can run them as they are. Then replace the addresses with those of your own API.

## Running an example

Install the tool first, then run a script:

```bash
npm install -g @pingpong-js/cli
bash simple-get.sh
```

The scripts for collections and environments save data in `~/.config/pingpong`, like the tool always does.

## Overview

| Topic | Script | What it shows |
|---|---|---|
| **Requests** | [simple-get.sh](simple-get.sh) | Loading data with GET |
| | [post-json.sh](post-json.sh) | Sending JSON with POST |
| | [headers-auth.sh](headers-auth.sh) | Headers and authentication |
| | [file-from-body.sh](file-from-body.sh) | Reading the request body from a file |
| | [file-upload.sh](file-upload.sh) | Uploading files |
| | [interactive-mode.sh](interactive-mode.sh) | Building a request step by step |
| **Checks** | [assertions-basic.sh](assertions-basic.sh) | Checking status, headers and body |
| | [assertions-advanced.sh](assertions-advanced.sh) | Several checks, and using them in CI |
| **Variables** | [environment-variables.sh](environment-variables.sh) | Switching between servers with environments |
| | [request-chaining.sh](request-chaining.sh) | Using a value of one response in the next request |
| **Collections** | [collection-create.sh](collection-create.sh) | Creating a collection |
| | [collection-run.sh](collection-run.sh) | Running a collection |
| | [collection-export.sh](collection-export.sh) | Exporting and importing a collection |
| **Load tests** | [load-test-basic.sh](load-test-basic.sh) | Many requests at once |
| | [load-test-advanced.sh](load-test-advanced.sh) | A given rate over a period of time |
| | [load-test-collection.sh](load-test-collection.sh) | A whole collection under load |
| **More** | [cookie-management.sh](cookie-management.sh) | Listing, exporting and deleting cookies |
| | [proxy-support.sh](proxy-support.sh) | Sending requests through a proxy |

The [readme of the tool](../README.md) describes every command and option.
