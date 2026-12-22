// Public data only. Follow the order returned by pinnedItems, including other owners' repositories.
const profile = `query Profile($login: String!) {
  user(login: $login) {
    login
    pinnedItems(first: 6, types: [REPOSITORY]) {
      nodes {
        ... on Repository {
          name nameWithOwner isPrivate stargazerCount forkCount primaryLanguage { name }
        }
      }
    }
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`
const languages = `query Languages($login: String!, $cursor: String) {
  user(login: $login) {
    repositories(first: 50, after: $cursor, ownerAffiliations: [OWNER], privacy: PUBLIC, isFork: false) {
      pageInfo { hasNextPage endCursor }
      nodes {
        nameWithOwner stargazerCount
        languages(first: 100, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name } }
          pageInfo { hasNextPage }
        }
      }
    }
  }
}`
async function query(document, variables) {
  const token = process.env.GITHUB_TOKEN
  if (!token) throw new Error('Set GITHUB_TOKEN to read GitHub GraphQL.')
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST', signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type':'application/json', Authorization: 'Bearer '+token },
    body: JSON.stringify({query:document, variables})
  })
  if (!response.ok) throw new Error('GitHub GraphQL returned HTTP '+response.status)
  const {data, errors} = await response.json()
  if (errors?.length || !data?.user) throw new Error(errors?.[0]?.message || 'No public profile')
  return data.user
}

export async function fetchProfile(login, request=query) {
  const user = await request(profile, {login})
  const repos = []
  let cursor = null
  for (let page=0; page<20; page++) {
    const {repositories} = await request(languages, {login, cursor})
    for (const r of repositories.nodes) {
      if (r.languages.pageInfo.hasNextPage) throw new Error('Language data truncated: '+r.nameWithOwner)
      repos.push(r)
    }
    if (!repositories.pageInfo.hasNextPage) {
      return {
        login: user.login,
        pins: user.pinnedItems.nodes.filter(r=>!r.isPrivate),
        days: user.contributionsCollection.contributionCalendar.weeks.flatMap(w=>w.contributionDays),
        repos
      }
    }
    cursor = repositories.pageInfo.endCursor
  }
  throw new Error('Repository list truncated')
}
