export function listingIdentity(input: string) {
  try {
    const u = new URL(input);
    if (
      u.username ||
      u.password ||
      u.port ||
      !/^https?:$/.test(u.protocol) ||
      !/^(www\.)?avto\.net$/.test(u.hostname) ||
      !/^\/ads\/details\.asp$/i.test(u.pathname)
    )
      return null;
    const ids = [...u.searchParams].filter(
      ([key]) => key.toLowerCase() === "id",
    );
    if (ids.length !== 1 || !/^[1-9]\d{0,15}$/.test(ids[0][1])) return null;
    const id = ids[0][1];
    return {
      id: "avto_" + id,
      url: "https://www.avto.net/Ads/details.asp?id=" + id,
    };
  } catch {
    return null;
  }
}
