export const SAMPLE_META = {
  title: 'Sentiment Classification of Mobile App Reviews Using Naive Bayes',
  abstract:
    'User reviews are a rich source of feedback for mobile application developers. This paper presents a lightweight sentiment classifier built on a Naive Bayes model and evaluates it on 12,000 labeled reviews. The model reaches an F1 score of 0.85 and trains in under one minute on a standard laptop.',
  keywords: 'sentiment analysis, naive Bayes, text classification, mobile applications',
  runninghead: '',
  shorttitle: 'Sentiment Classification',
  authors: [
    { name: 'Andi Pratama', dept: 'Department of Informatics', institution: 'Universitas Contoh', city: 'Bekasi, Indonesia', email: 'andi@example.ac.id' },
    { name: 'Sari Wulandari', dept: 'Department of Informatics', institution: 'Universitas Contoh', city: 'Bekasi, Indonesia', email: 'sari@example.ac.id' },
  ],
  sections: [
    {
      title: 'Introduction',
      body: String.raw`Mobile application stores receive thousands of reviews every day. Reading them manually is slow, so developers need an automatic way to find out whether users are satisfied.

In this paper we build a simple sentiment classifier that is fast, easy to reproduce, and accurate enough for daily use.

The main contributions of this work are a clean preprocessing pipeline, a compact model that trains in seconds, and an open evaluation on real user reviews.`,
    },
    {
      title: 'Method',
      body: String.raw`Each review is converted into word counts. The classifier then picks the class with the highest posterior probability, as shown in

\begin{equation}
P(c \mid d) = \frac{P(d \mid c)\,P(c)}{P(d)}
\end{equation}

where $c$ is the sentiment class and $d$ is a review \cite{ref2}.

The pipeline has three steps:
\begin{itemize}
\item Clean the text and remove stop words.
\item Count the remaining words in each review.
\item Train the model and measure its accuracy.
\end{itemize}`,
    },
    {
      title: 'Results',
      body: String.raw`Table~\ref{tab:results} compares the proposed model with a stronger baseline \cite{ref1}. Naive Bayes is slightly less accurate but much faster to train.

\begin{table}[!t]
  \centering
  \caption{Classification results}
  \label{tab:results}
  \begin{tabular}{lccc}
    \hline
    \textbf{Model} & \textbf{Precision} & \textbf{Recall} & \textbf{F1} \\
    \hline
    Naive Bayes & 0.86 & 0.84 & 0.85 \\
    Logistic Regression & 0.88 & 0.87 & 0.87 \\
    \hline
  \end{tabular}
\end{table}`,
    },
    {
      title: 'Conclusion',
      body: 'A simple Naive Bayes model is a practical starting point for review analysis. Future work will add support for mixed Indonesian and English reviews.',
    },
  ],
  references: [
    { key: 'ref1', text: 'A. Author and B. Author, "Title of an example article about review analysis," Journal Name, vol. 1, no. 1, pp. 1-10, 2024.' },
    { key: 'ref2', text: 'C. Author, Title of an Example Book on Text Classification. City: Publisher, 2023.' },
    { key: 'ref3', text: 'D. Author, "Title of an example conference paper," in Proc. Example Conf., 2022, pp. 20-27.' },
  ],
};
