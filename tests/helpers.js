/** Turns a call to the mocked `sql` tag back into its query text and parameter values. */
export function sqlCall(sqlMock, index = 0) {
    const [strings, ...values] = sqlMock.mock.calls[index];
    return { text: strings.join("?").replace(/\s+/g, " ").trim(), values };
}
