# Changelog

## [2.1.0] - not released

### Changed
- Needs Node 22.19 and Zod 3.25 or 4. Works with `@pingpong-js/fetch` 2 and 3
- A successful answer that isn't JSON fails validation, except 204, 205 and HEAD
- `withZodRegistry` matches the address without query and fragment

## [2.0.0] - 2026-12-26

### Changed
- Needs `@pingpong-js/fetch` 2
- `withZodRegistry` has no second argument any more. It knows the address of each answer
- `createTypedClient` throws a `RequestFailedError` for a failed request, instead of a validation error

### Fixed
- `withZodRegistry` mixed up the addresses of parallel requests
- Patterns with the flag `g` only matched every second time
- `withZodParse` ignored `statusCodes`, and said nothing with `strict: false`
